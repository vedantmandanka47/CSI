import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { temporaryCluster } from './temporary-cluster.mjs';
await temporaryCluster(async ({ auth, dir, db, env, run, port }) => {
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
});
