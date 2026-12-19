import pg from 'pg';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { pathToFileURL } from 'node:url';

export async function inventory(client, includeIds = false) {
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try {
    const rows = async (sql) => (await client.query(sql)).rows;
    await client.query("SET LOCAL statement_timeout = '15s'");
    const tables = await rows(`SELECT tablename FROM pg_tables WHERE schemaname='public'
      AND tablename <> '_prisma_migrations' ORDER BY tablename`);
    const counts = {};
    for (const { tablename } of tables) {
      const table = tablename.replaceAll('"', '""');
      counts[tablename] = (await rows(`SELECT count(*)::int AS n FROM public."${table}"`))[0].n;
    }

    const statuses = await rows(
      'SELECT status, count(*)::int AS n FROM users GROUP BY status ORDER BY status',
    );
    const roles = await rows(`SELECT code, count(a.id)::int AS total,
      count(distinct a.user_id) FILTER (WHERE a.term_start <= now()
        AND (a.term_end IS NULL OR a.term_end > now()) AND u.status = 'active')::int AS active_users
      FROM roles r LEFT JOIN role_assignments a ON r.id=a.role_id
      LEFT JOIN users u ON u.id=a.user_id GROUP BY code ORDER BY code`);
    const reviews = await rows(`WITH normalized AS (
        SELECT id, nullif(upper(trim(enrollment_no)), '') AS key FROM users
      ), candidates AS (
        SELECT *, count(*) OVER (PARTITION BY key) AS matches FROM normalized
      )
      SELECT id, CASE WHEN key IS NULL THEN 'missing'
        WHEN matches > 1 THEN 'collision' ELSE 'distinct' END AS enrollment,
        EXISTS (SELECT FROM roster_entries WHERE upper(trim(enrollment_no)) = key) AS roster_match,
        EXISTS (SELECT FROM role_assignments a JOIN roles r ON r.id=a.role_id
          WHERE a.user_id=candidates.id AND r.code='admin'
          AND a.term_start <= now() AND (a.term_end IS NULL OR a.term_end > now())) AS legacy_admin
      FROM candidates ORDER BY id`);
    // This legacy schema has no evidence of payment or approved expiry.
    return {
      counts,
      statuses,
      roles,
      pendingMembershipReview: reviews.length,
      missingEnrollment: reviews.filter((r) => r.enrollment === 'missing').length,
      collidingAccounts: reviews.filter((r) => r.enrollment === 'collision').length,
      rosterMatches: reviews.filter((r) => r.roster_match).length,
      ...(includeIds ? { reviews } : {}),
    };
  } finally {
    await client.query('ROLLBACK');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const connectionString =
    process.env.PHASE0_DATABASE_URL ?? parse(readFileSync('apps/api/.env')).DATABASE_URL;
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(connectionString).hostname)) {
    throw new Error('Use a local baseline copy.');
  }
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    console.log(
      JSON.stringify(await inventory(client, process.argv.includes('--review-ids')), null, 2),
    );
  } finally {
    await client.end();
  }
}
