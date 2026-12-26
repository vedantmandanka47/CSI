/**
 * CSI GCET SB — First Administrator Bootstrap Utility (Section 4.5)
 *
 * Rules:
 * 1. Forbids demo users and demo passwords.
 * 2. Prompts interactively for email, name, and password (or generates one-time password).
 * 3. Refuses to run if an admin already exists.
 * 4. Hashes password with Argon2id.
 * 5. Writes an immutable audit-log entry (without logging password or hashes).
 * 6. Never stores credentials in any file.
 */

import { resolve, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { randomBytes } from 'node:crypto';
import { Client } from 'pg';
import dotenv from 'dotenv';
import argon2 from 'argon2';

// Load environment from apps/api/.env
const apiEnvPath = resolve(join('apps', 'api', '.env'));
dotenv.config({ path: apiEnvPath });

export const ALLOWED_LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];
export const ALLOWED_BOOTSTRAP_DATABASES = ['csi_gcet_dev', 'csi_gcet_test'];

export function isProductionFlagActive(
  args: string[],
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return (
    args.includes('--production') ||
    args.includes('--remote') ||
    env.ALLOW_PRODUCTION_BOOTSTRAP === 'true'
  );
}

export function validateHostSafety(
  hostname: string,
  isProduction: boolean,
): { allowed: boolean; error?: string } {
  if (ALLOWED_LOCAL_HOSTS.includes(hostname) || isProduction) {
    return { allowed: true };
  }
  return {
    allowed: false,
    error: `Refused execution against non-local host "${hostname}". To run against a remote/staging/production database, re-run with --production.`,
  };
}

export function validateDatabaseNameSafety(
  dbName: string,
  isProduction: boolean,
): { allowed: boolean; error?: string } {
  if (ALLOWED_BOOTSTRAP_DATABASES.includes(dbName) || isProduction) {
    return { allowed: true };
  }
  return {
    allowed: false,
    error: `Administrator bootstrap is strictly restricted to approved local databases: [${ALLOWED_BOOTSTRAP_DATABASES.join(', ')}]. To run against a production/custom database, re-run with --production.`,
  };
}

export function generateSecureOtp(length = 20): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';
  const bytes = randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    const byteVal = bytes[i];
    if (byteVal !== undefined) {
      result += chars[byteVal % chars.length];
    }
  }
  return result;
}

export async function main() {
  const dbUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

  if (!dbUrl) {
    console.error('[FATAL] DATABASE_URL is not defined in environment or apps/api/.env');
    process.exit(1);
  }

  // 1. Static URL and Host verification (U1 / Finding F-01)
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(dbUrl);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[FATAL] Failed to parse database URL:', message);
    process.exit(1);
  }

  const isProduction = isProductionFlagActive(process.argv, process.env);
  const hostCheck = validateHostSafety(parsedUrl.hostname, isProduction);
  if (!hostCheck.allowed) {
    console.error('================================================================');
    console.error(' [REFUSED] REMOTE TARGET DETECTED!');
    console.error(` ${hostCheck.error}`);
    console.error('================================================================');
    process.exit(1);
  }
  console.log('================================================================');
  console.log(' CSI GCET SB — Administrator Bootstrap (Section 4.5)');
  console.log(' Hard Rule: No demo credentials. Passwords are never saved to disk.');
  console.log('================================================================\n');

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  try {
    // 0. Live database target allowlist verification (U1 / Finding F-01)
    const dbResult = await client.query<{ current_database: string }>('SELECT current_database();');
    const liveDbName = dbResult.rows[0]?.current_database ?? '';

    const dbCheck = validateDatabaseNameSafety(liveDbName, isProduction);
    if (!dbCheck.allowed) {
      console.error('================================================================');
      console.error(' [REFUSED] DATABASE ALLOWLIST VIOLATION DETECTED!');
      console.error(` Connected server reports current_database() = "${liveDbName}".`);
      console.error(` ${dbCheck.error}`);
      console.error('================================================================');
      try {
        await client.end();
      } catch {
        // ignore cleanup error
      }
      process.exit(1);
    }

    if (isProduction) {
      console.warn('================================================================');
      console.warn(' [WARNING] PRODUCTION BOOTSTRAP MODE ENABLED');
      console.warn(` Target Database: "${liveDbName}" on host "${parsedUrl.hostname}"`);
      console.warn(' This operation will initialize the primary system administrator.');
      console.warn('================================================================\n');

      let confirmed = false;
      const confirmArg = process.argv.find((a) => a.startsWith('--confirm='));
      if (confirmArg && confirmArg.split('=')[1] === 'CONFIRM_PRODUCTION_BOOTSTRAP') {
        confirmed = true;
      } else {
        const rlConfirm = createInterface({ input, output });
        const answer = await rlConfirm.question(
          ' Type "CONFIRM_PRODUCTION_BOOTSTRAP" to proceed: ',
        );
        rlConfirm.close();
        confirmed = answer.trim() === 'CONFIRM_PRODUCTION_BOOTSTRAP';
      }

      if (!confirmed) {
        console.error('\n[ABORTED] Confirmation phrase did not match. Aborting bootstrap.\n');
        try {
          await client.end();
        } catch {
          // ignore cleanup error
        }
        process.exit(1);
      }
      console.log('[CONFIRMED] Production bootstrap authorization confirmed.\n');
    }

    console.log(`[VERIFIED] Operating against authorized database: "${liveDbName}".\n`);

    // 1. Check if the 'users' table exists
    const tableCheck = await client.query<{ exists: boolean }>(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'users'
      );
    `);

    const usersTableExists = tableCheck.rows[0]?.exists;
    if (!usersTableExists) {
      console.error('[FATAL] "users" table does not exist. Please run migrations first.');
      try {
        await client.end();
      } catch {
        // ignore cleanup error
      }
      process.exit(1);
    }

    // 2. Fetch the admin role ID
    const adminRoleRes = await client.query<{ id: string }>(
      `SELECT id FROM roles WHERE code = 'president';`,
    );

    if (adminRoleRes.rows.length === 0) {
      console.error('[FATAL] President role not found in roles table. Please run db:seed first.');
      try {
        await client.end();
      } catch {
        // ignore cleanup error
      }
      process.exit(1);
    }

    const adminRoleId = adminRoleRes.rows[0]?.id;
    if (!adminRoleId) {
      console.error('[FATAL] Admin role ID missing. Please check database seeding.');
      try {
        await client.end();
      } catch {
        // ignore cleanup error
      }
      process.exit(1);
    }

    // 3. Check if an admin already exists in role_assignments
    const existingAdminRes = await client.query<{ count: string }>(
      `
      SELECT count(*) as count 
      FROM role_assignments 
      WHERE role_id = $1;
    `,
      [adminRoleId],
    );

    const adminCount = parseInt(existingAdminRes.rows[0]?.count ?? '0', 10);
    if (adminCount > 0) {
      console.error('================================================================');
      console.error(' [REFUSED] An administrator account already exists.');
      console.error(' Multiple bootstrap runs are strictly forbidden (Section 4.5).');
      console.error('================================================================');
      try {
        await client.end();
      } catch {
        // ignore cleanup error
      }
      process.exit(1);
    }

    // 4. Parse CLI arguments or prompt interactively
    const args = process.argv.slice(2);
    let email = '';
    let name = '';
    let password = '';
    let isAutoOtp = false;

    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--email' && args[i + 1] !== undefined) {
        email = args[i + 1] ?? '';
        i++;
      } else if (args[i] === '--name' && args[i + 1] !== undefined) {
        name = args[i + 1] ?? '';
        i++;
      } else if (args[i] === '--password' && args[i + 1] !== undefined) {
        password = args[i + 1] ?? '';
        i++;
      } else if (args[i] === '--generate-otp') {
        isAutoOtp = true;
      }
    }

    if (!email || !name || (!password && !isAutoOtp)) {
      const rl = createInterface({ input, output });

      if (!name) {
        name = (await rl.question('Enter Administrator Name: ')).trim();
      }

      if (!email) {
        email = (await rl.question('Enter Administrator Email: ')).trim();
      }

      if (!password && !isAutoOtp) {
        const chooseGenerated = (await rl.question('Generate a secure one-time password? (Y/n): '))
          .trim()
          .toLowerCase();

        if (chooseGenerated === '' || chooseGenerated === 'y' || chooseGenerated === 'yes') {
          isAutoOtp = true;
        } else {
          password = (await rl.question('Enter Administrator Password (min 12 chars): ')).trim();
        }
      }

      rl.close();
    }

    if (!email || !email.includes('@')) {
      console.error('[FATAL] A valid email address is required.');
      process.exit(1);
    }

    if (!name || name.length < 2) {
      console.error('[FATAL] A valid administrator name is required.');
      process.exit(1);
    }

    if (isAutoOtp) {
      password = generateSecureOtp(20);
      console.log('\n================================================================');
      console.log(` ONE-TIME ADMINISTRATOR PASSWORD: ${password}`);
      console.log(' WARNING: STORE THIS SECURELY NOW. It will NEVER be shown again.');
      console.log('================================================================\n');
    } else if (password.length < 12) {
      console.error('[FATAL] Password must be at least 12 characters.');
      process.exit(1);
    }

    // 5. Hash password using Argon2id (DEP-03, PRIV-13)
    console.log('Hashing password using Argon2id (memory-hard)...');
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });

    // 6. Execute atomic user creation and role assignment inside transaction
    console.log('Creating administrator account in database...');
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(74281903)');
    const check = await client.query('SELECT 1 FROM role_assignments WHERE role_id=$1 LIMIT 1', [
      adminRoleId,
    ]);
    if (check.rowCount) throw new Error('Presidency already initialized');

    try {
      // Insert user
      const userInsertRes = await client.query<{ id: string }>(
        `
        INSERT INTO users (name, email, password_hash, status)
        VALUES ($1, $2, $3, 'active')
        RETURNING id;
      `,
        [name, email.toLowerCase(), passwordHash],
      );

      const userId = userInsertRes.rows[0]?.id;
      if (!userId) {
        throw new Error('Failed to retrieve newly created user ID.');
      }

      // Assign the first presidency
      await client.query(
        `
        INSERT INTO role_assignments (user_id, role_id, term_start, term_end)
        VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '1 year');
      `,
        [userId, adminRoleId],
      );

      // Write immutable audit log entry (PRIV-12: no password or hash in audit log)
      await client.query(
        `
        INSERT INTO audit_log (actor_id, action, target_type, target_id, after_json)
        VALUES ($1, 'USER_BOOTSTRAP_ADMIN', 'users', $1, $2);
      `,
        [userId, JSON.stringify({ name, email: email.toLowerCase(), role: 'president' })],
      );

      await client.query('COMMIT');
      console.log(`\n[SUCCESS] Administrator "${name}" (${email}) created successfully.`);
      console.log(`[VERIFIED] User ID: ${userId}`);
      console.log('[VERIFIED] Role: president (active assignment)');
      console.log('[VERIFIED] Audit log entry recorded in append-only ledger.');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    }
  } finally {
    await client.end();
  }
}

if (
  process.argv[1] &&
  (process.argv[1].endsWith('bootstrap-admin.ts') || process.argv[1].endsWith('bootstrap-admin.js'))
) {
  main().catch((err) => {
    console.error('[FATAL] Bootstrap admin execution failed:', err);
    process.exit(1);
  });
}
