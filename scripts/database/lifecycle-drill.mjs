import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import pg from 'pg';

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

  const migrations = readdirSync(root)
    .filter((m) => /^\d/.test(m))
    .sort();
  await db('postgres', async (c) => {
    await c.query('CREATE ROLE csi_app NOLOGIN');
    await c.query('CREATE DATABASE recovered');
    for (const m of migrations) await c.query(readFileSync(join(root, m, 'migration.sql'), 'utf8'));
  });
  const url = 'postgresql://drill:' + auth.password + '@127.0.0.1:' + port + '/';
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: url + 'postgres',
    MIGRATION_DATABASE_URL: url + 'postgres',
    STORAGE_DRIVER: 'local',
    STORAGE_ROOT_DIR: join(dir, 'storage'),
  });
  const { PrismaService } = await import('../../apps/api/src/infra/prisma/prisma.service.ts');
  const { Lifecycle } = await import('../../apps/api/src/modules/maintenance/lifecycle.ts');
  const { backup, day } = await import('../../apps/api/src/modules/maintenance/lifecycle-files.ts');
  const source = new PrismaService();
  const restored = new PrismaService({ datasourceUrl: url + 'recovered' });
  const now = new Date();
  try {
    const member = await source.user.create({
      data: {
        email: 'expired@example.invalid',
        name: 'Expired',
        passwordHash: '!',
        status: 'active',
        membershipExpiresAt: new Date(+now - 8 * day),
      },
    });
    const survivor = await source.user.create({
      data: { email: 'other@example.invalid', name: 'Other', passwordHash: '!', status: 'active' },
    });
    await backup(dir, new Date(+now - 8 * day), 2);
    await backup(dir, now, 2);
    const dumps = readdirSync(dir).filter((f) => f.endsWith('.dump'));
    assert.equal(dumps.length, 1);
    await new Lifecycle(source).processMember(member.id, now, dir);
    assert.equal(await source.user.count({ where: { id: member.id } }), 0);
    Object.assign(env, {
      PGHOST: auth.host,
      PGPORT: String(port),
      PGUSER: auth.user,
      PGPASSWORD: auth.password,
    });
    run(
      'pg_restore',
      '--exit-on-error',
      '--single-transaction',
      '-d',
      'recovered',
      join(dir, dumps[0]),
    );
    assert.equal(await restored.user.count({ where: { id: member.id } }), 1);
    const service = new Lifecycle(restored);
    await service.replay(dir, now);
    await service.replay(dir, now);
    assert.equal(await restored.user.count({ where: { id: member.id } }), 0);
    assert.equal(await restored.user.count({ where: { id: survivor.id } }), 1);
    console.log(
      'PASS daily backup rotation, isolated restore, deletion replay twice and surviving account',
    );
  } finally {
    await source.$disconnect();
    await restored.$disconnect();
  }
} finally {
  if (started) run('pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop');
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
