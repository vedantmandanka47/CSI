import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readdir, rename, unlink, writeFile, readFile, chmod } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { env } from '../../config/env.js';

const run = promisify(execFile);
export const day = 86400000;
const marker = /^removed-([a-f0-9-]{36})\.json$/;
export async function prepare(dir: string) {
  if (!isAbsolute(dir)) throw Error('Use a private absolute directory');
  await mkdir(dir, { recursive: true, mode: 0o700 });
}
export async function journal(dir: string, id: string, now: Date) {
  await prepare(dir);
  const target = join(dir, 'removed-' + id + '.json');
  await writeFile(target + '.partial', JSON.stringify({ at: now.toISOString() }), {
    mode: 0o600,
    flush: true,
  });
  await rename(target + '.partial', target);
}
export async function removals(dir: string) {
  const result: { id: string; at: Date }[] = [];
  for (const name of await readdir(dir)) {
    const match = marker.exec(name);
    if (match) {
      const at = new Date(JSON.parse(await readFile(join(dir, name), 'utf8')).at);
      if (!Number.isFinite(+at)) throw Error('Invalid erasure journal');
      result.push({ id: match[1]!, at });
    }
  }
  return result;
}
export async function backup(dir: string, now: Date, hour: number) {
  await prepare(dir);
  const shifted = new Date(+now + (5.5 - hour) * 3600000);
  const date = shifted.toISOString().slice(0, 10);
  const name = 'csi-' + date + '.dump';
  const entries = await readdir(dir);
  for (const file of entries) {
    if (!/^csi-\d{4}-\d{2}-\d{2}\.dump(?:\.partial)?$/.test(file)) continue;
    const stamp = Date.parse(file.slice(4, 14) + 'T00:00:00Z');
    if (+shifted - stamp >= 7 * day) await unlink(join(dir, file));
  }
  // Keep erasure IDs through the entire backup window, never the user's identity.
  for (const record of await removals(dir)) {
    if (+now - +record.at >= 8 * day) await unlink(join(dir, 'removed-' + record.id + '.json'));
  }
  if (entries.includes(name)) return;
  const url = new URL(env.DATABASE_URL);
  const schema = url.searchParams.get('schema') ?? 'public';
  if (!/^[a-zA-Z0-9_]+$/.test(schema)) throw Error('Invalid schema');
  const temp = join(dir, name + '.partial');
  const options = {
    env: {
      ...process.env,
      PGHOST: url.hostname,
      PGPORT: url.port || '5432',
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
      PGSSLMODE: url.searchParams.get('sslmode') ?? 'prefer',
    },
    timeout: 600000,
  };
  await run(
    'pg_dump',
    [
      '-Fc',
      ...(schema === 'public' ? [] : ['--schema', schema]),
      '--exclude-table-data=' + schema + '.member_recovery',
      '--exclude-table-data=' + schema + '.motion_payloads',
      '-f',
      temp,
    ],
    options,
  );
  await chmod(temp, 0o600);
  await run('pg_restore', ['--list', temp], options);
  await rename(temp, join(dir, name));
}
