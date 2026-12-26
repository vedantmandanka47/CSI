import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import pg from 'pg';

export async function temporaryCluster(work) {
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
    return await work({ auth, dir, db, env, run, port });
  } finally {
    if (started) run('pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop');
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
