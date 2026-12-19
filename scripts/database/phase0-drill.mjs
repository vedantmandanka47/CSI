import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import pg from 'pg';
import { inventory } from './phase0-inventory.mjs';

// Never resolve an application database URL. Use a fresh password and a loopback-only cluster.
const socket = createServer();
await new Promise((resolve, reject) =>
  socket.once('error', reject).listen(0, '127.0.0.1', resolve),
);
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const dir = mkdtempSync(join(tmpdir(), 'csi-drill-'));
const data = join(dir, 'data');
const auth = { user: 'drill', password: randomUUID(), host: '127.0.0.1', port };
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^PG/i.test(k)));
const run = (bin, ...args) =>
  execFileSync(bin, args, { windowsHide: true, env, stdio: ['ignore', 'ignore', 'inherit'] });
const db = async (database, fn) => {
  const client = new pg.Client({ ...auth, database });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
};
const snapshot = async (c) => ({
  summary: await inventory(c, true),
  users: (await c.query('SELECT * FROM users ORDER BY id')).rows,
  assignments: (await c.query('SELECT * FROM role_assignments ORDER BY id')).rows,
});
let started = false;
try {
  const pw = join(dir, 'pw');
  writeFileSync(pw, auth.password + '\n', { mode: 0o600 });
  run(
    'initdb',
    '-D',
    data,
    '-U',
    auth.user,
    '--pwfile',
    pw,
    '-A',
    'scram-sha-256',
    '-E',
    'UTF8',
    '--locale=C',
  );
  rmSync(pw);
  run(
    'pg_ctl',
    '-D',
    data,
    '-l',
    join(dir, 'server.log'),
    '-o',
    `-h 127.0.0.1 -p ${port}`,
    '-w',
    'start',
  );
  started = true;
  const root = 'apps/api/prisma/migrations';
  const migrations = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((name) => name <= '20261114000000_rate_limit_entries')
    .sort();
  assert.equal(migrations.length, 20);
  const before = await db('postgres', async (c) => {
    await c.query('CREATE ROLE csi_app NOLOGIN');
    await c.query('CREATE DATABASE recovered');
    for (const m of migrations) {
      await c.query(readFileSync(join(root, m, 'migration.sql'), 'utf8'));
    }
    await c.query(`INSERT INTO users (name,email,enrollment_no,password_hash,status)
      VALUES ('One','one@example.invalid','A1','disabled','active'),
      ('Two','two@example.invalid',' a1 ','disabled','pending'),
      ('Three','three@example.invalid',NULL,'disabled','active'),
      ('Four','four@example.invalid','B2','disabled','active');
      INSERT INTO roles (code,name,description) VALUES ('admin','Admin','Legacy');
      INSERT INTO role_assignments (user_id,role_id)
        SELECT users.id,roles.id FROM users CROSS JOIN roles WHERE users.name='Three' AND roles.code='admin'`);
    return snapshot(c);
  });
  assert.equal(before.summary.collidingAccounts, 2);
  assert.equal(before.summary.missingEnrollment, 1);
  assert.equal(before.summary.pendingMembershipReview, 4);
  assert.equal(Object.keys(before.summary.counts).length, 30);
  assert.equal(before.summary.roles.find((r) => r.code === 'admin').active_users, 1);
  assert.equal(before.summary.reviews.filter((r) => r.legacy_admin).length, 1);
  const dump = join(dir, 'baseline.dump');
  Object.assign(env, {
    PGHOST: auth.host,
    PGPORT: String(port),
    PGUSER: auth.user,
    PGPASSWORD: auth.password,
  });
  run('pg_dump', '-Fc', '-f', dump, 'postgres');
  run('pg_restore', '--exit-on-error', '--single-transaction', '-d', 'recovered', dump);
  await db('recovered', async (c) => {
    assert.deepEqual(await snapshot(c), before);
    await c.query('BEGIN');
    await c.query(`ALTER TABLE users ADD COLUMN review_state text;
      UPDATE users SET review_state='manual';
      CREATE TABLE membership_review (user_id uuid PRIMARY KEY REFERENCES users(id));
      INSERT INTO membership_review SELECT id FROM users WHERE review_state='manual'`);
    assert.equal((await c.query('SELECT * FROM membership_review')).rowCount, 4);
    await c.query('ROLLBACK');
    assert.equal((await c.query("SELECT to_regclass('membership_review') AS t")).rows[0].t, null);
    assert.deepEqual(await snapshot(c), before);
  });
  console.log(
    `PASS: ${migrations.length} migrations, ${Object.keys(before.summary.counts).length} tables, restore and rollback matched.`,
  );
} finally {
  if (started) run('pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop');
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
