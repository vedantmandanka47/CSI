// Run only on a disconnected restore and its isolated storage copy.
import { isAbsolute } from 'node:path';
import { stat } from 'node:fs/promises';
const {
  CSI_RESTORE_URL: target,
  CSI_RESTORE_STORAGE: storage,
  CSI_LIFECYCLE_DIR: dir,
} = process.env;
if (!target || !storage || !dir || !isAbsolute(storage) || !isAbsolute(dir))
  throw Error(
    'Supply an isolated restore URL, absolute storage copy and current journal directory.',
  );
const url = new URL(target);
if (
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  !/^\/csi_restore_[a-z0-9_]+$/.test(url.pathname) ||
  url.search
)
  throw Error('Expected a local csi_restore_* database.');
if (!(await stat(storage)).isDirectory() || !(await stat(dir)).isDirectory())
  throw Error('Missing restore inputs.');
Object.assign(process.env, {
  DATABASE_URL: target,
  MIGRATION_DATABASE_URL: target,
  STORAGE_DRIVER: 'local',
  STORAGE_ROOT_DIR: storage,
});
const { PrismaService } = await import('../../apps/api/src/infra/prisma/prisma.service.ts');
const { StorageService } = await import('../../apps/api/src/common/storage/storage.service.ts');
const { Lifecycle } = await import('../../apps/api/src/modules/maintenance/lifecycle.ts');
const db = new PrismaService({ datasourceUrl: target });
try {
  const [row] = await db.$queryRaw`SELECT current_database() AS name`;
  if ('/' + row.name !== url.pathname) throw Error('Wrong target');
  const service = new Lifecycle(db, null, new StorageService());
  await service.replay(dir, new Date());
  console.log(
    'Deletion replay complete. Review holds, expiry and privileges before opening access.',
  );
} finally {
  await db.$disconnect();
}
