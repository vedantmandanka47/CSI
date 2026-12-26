import { temporaryCluster } from '../database/temporary-cluster.mjs';
import { spawn } from 'node:child_process';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../../apps/api/dist/common/crypto/tokens.js';

const routes = JSON.parse(readFileSync('apps/web/.next/routes-manifest.json', 'utf8'));
const proxy = Object.values(routes.rewrites)
  .flat()
  .find((r) => r.source === '/api/:path*');
if (
  !['http://localhost:4000/api/:path*', 'http://127.0.0.1:4000/api/:path*'].includes(
    proxy?.destination,
  )
)
  throw Error('Build with API_INTERNAL_URL=http://127.0.0.1:4000 for local rehearsal.');
const host = '127.0.0.1';
const web = 'http://127.0.0.1:34781';
const secret = () => randomBytes(32).toString('hex');
const password = 'Aa1!' + secret().slice(0, 18);
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
// A loopback mail sink for the two synthetic inboxes. Discard every message after the run.
function sink(dir) {
  let outages = 3;
  return createServer((socket) => {
    let pending = '',
      data = false,
      body = '';
    const reply = (line) => socket.write(line + '\r\n');
    socket.on('error', () => socket.destroy());
    reply('220 rehearsal');
    socket.on('data', (chunk) => {
      pending += chunk;
      while (pending.includes('\r\n')) {
        const end = pending.indexOf('\r\n'),
          line = pending.slice(0, end);
        pending = pending.slice(end + 2);
        if (data && line !== '.') {
          body += line + '\n';
          continue;
        }
        if (data) {
          const text = body.replace(/=\n/g, '').replace(/=3D/g, '=');
          const match = text.match(/code is ([A-Za-z0-9_-]+)\./);
          const token = text.match(/verify-email#token=([A-Za-z0-9_%.-]+)/);
          if (match && outages > 0) {
            outages--;
            data = false;
            body = '';
            reply('451 simulated temporary outage');
            continue;
          }
          if (match) writeFileSync(join(dir, 'code'), match[1], { mode: 0o600 });
          if (token) writeFileSync(join(dir, 'verify'), token[1], { mode: 0o600 });
          data = false;
          body = '';
          reply('250 accepted');
        } else if (line === 'DATA') {
          data = true;
          reply('354 start');
        } else if (line === 'QUIT') {
          reply('221 bye');
          socket.end();
        } else reply('250 OK');
      }
    });
  });
}
await temporaryCluster(async ({ db, dir, port }) => {
  const appPassword = secret();
  const migrationPassword = secret();
  await db('postgres', async (c) => {
    await c.query("CREATE ROLE csi_app LOGIN PASSWORD '" + appPassword + "'");
    await c.query("CREATE ROLE csi_migrator LOGIN PASSWORD '" + migrationPassword + "'");
    await c.query('CREATE DATABASE csi_gcet_test OWNER csi_migrator');
  });
  const owner =
    'postgresql://csi_migrator:' + migrationPassword + '@' + host + ':' + port + '/csi_gcet_test';
  const runtime =
    'postgresql://csi_app:' + appPassword + '@' + host + ':' + port + '/csi_gcet_test';
  const prisma = new PrismaClient({ datasourceUrl: owner });
  const storage = join(dir, 'storage');
  mkdirSync(storage);
  const mail = sink(dir);
  const children = [];
  try {
    mail.listen(0, host);
    await once(mail, 'listening');
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) =>
          /^(path|systemroot|temp|tmp|home|userprofile|localappdata|appdata|comspec|pathext|playwright_browsers_path)$/i.test(
            key,
          ),
        ),
      ),
      NODE_ENV: 'production',
      DATABASE_URL: runtime,
      MIGRATION_DATABASE_URL: owner,
      PUBLIC_APP_URL: web,
      API_INTERNAL_URL: 'http://127.0.0.1:4000',
      API_PORT: '4000',
      API_LOOPBACK_ONLY: 'true',
      SESSION_SECRET: secret(),
      CSRF_SECRET: secret(),
      APP_ENCRYPTION_KEY: secret(),
      QR_SIGNING_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }),
      QR_SIGNING_PUBLIC_KEY: publicKey.export({ type: 'spki', format: 'pem' }),
      STORAGE_DRIVER: 'local',
      STORAGE_ROOT_DIR: storage,
      MAIL_HOST: host,
      MAIL_PORT: String(mail.address().port),
      MAIL_USER: '',
      MAIL_PASS: '',
      MAIL_FROM: 'test@example.invalid',
    };
    const start = (args, extra = {}) => {
      const child = spawn(process.execPath, args, {
        env: { ...env, ...extra },
        windowsHide: true,
        stdio: ['ignore', 'inherit', 'inherit'],
      });
      children.push(child);
      return child;
    };
    const check = async (child) => {
      const [code] = await once(child, 'exit');
      if (code !== 0) throw Error('Rehearsal step failed: ' + child.spawnargs[1]);
    };
    await check(
      start(['--import', 'tsx', 'scripts/database/test-migration-lifecycle.ts'], {
        NODE_ENV: 'test',
        TEST_DATABASE_DISPOSABLE: 'true',
      }),
    );
    await check(start(['--import', 'tsx', 'apps/api/prisma/seed.ts'], { DATABASE_URL: owner }));
    const passwordHash = await hashPassword(password);
    for (const role of ['member', 'president']) {
      await prisma.user.create({
        data: {
          email: role + '@example.invalid',
          name: 'Test ' + role,
          passwordHash,
          status: 'active',
          enrollmentNo: role === 'member' ? 'TEST1001' : 'TEST1002',
          roleAssignments: {
            create: [...new Set(['member', role])].map((code) => ({ role: { connect: { code } } })),
          },
        },
      });
    }
    const terms = { upi: 'rehearsal@example', plans: [{ years: 1, paise: 10000 }] };
    await prisma.event.create({
      data: {
        title: 'Robotics lab',
        slug: 'robotics-lab',
        description: 'Build and test a small robot.',
        category: 'workshop',
        state: 'published',
        capacity: 40,
        startsAt: new Date(Date.now() + 86400000),
        endsAt: new Date(Date.now() + 90000000),
      },
    });
    const folder = join(storage, 'workspaces', 'assets');
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'closed.txt'), 'fixture');
    await prisma.assetRemoval.create({ data: { path: 'closed.txt' } });
    await prisma.driveWindow.upsert({
      where: { type: 'membership' },
      create: {
        ...terms,
        type: 'membership',
        opensAt: new Date(Date.now() - 60000),
        closesAt: new Date(Date.now() + 3600000),
      },
      update: {
        ...terms,
        isOpen: true,
        opensAt: new Date(Date.now() - 60000),
        closesAt: new Date(Date.now() + 3600000),
      },
    });
    for (const [args, url] of [
      [['apps/api/dist/main.js'], env.API_INTERNAL_URL + '/api/health/ready'],
      [
        ['node_modules/next/dist/bin/next', 'start', 'apps/web', '-p', '34781', '-H', host],
        web + '/api/health/ready',
      ],
    ]) {
      const child = start(args);
      let ready = false;
      for (let i = 0; i < 100; i++) {
        await sleep(200);
        if (child.exitCode !== null) break;
        try {
          if (
            (await (await fetch(url, { signal: AbortSignal.timeout(1500) })).json()).status ===
            'ready'
          ) {
            ready = true;
            break;
          }
        } catch {
          /* server still starting */
        }
      }
      if (!ready || child.exitCode !== null) throw Error('Server unavailable ' + url);
    }
    if (existsSync(join(folder, 'closed.txt')) || (await prisma.assetRemoval.count()))
      throw Error('Pending file was not removed');
    console.log('PASS pending asset cleanup');
    await check(
      start(
        ['node_modules/@playwright/test/cli.js', 'test', '--config', 'playwright.live.config.ts'],
        { REHEARSAL_DIR: dir, REHEARSAL_PASSWORD: password },
      ),
    );
  } finally {
    for (const child of children.reverse())
      if (child.exitCode === null && child.signalCode === null) {
        const done = once(child, 'exit');
        child.kill();
        await done;
      }
    mail.close();
    await prisma.$disconnect();
  }
});
