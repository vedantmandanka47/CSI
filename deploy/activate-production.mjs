// Run only as the final step of a production deployment, from the repository root.
import { execFileSync } from 'node:child_process';
import { rename, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { ensureRelease, releaseProduction } from './calver.mjs';

const repo = 'vedantmandanka47/CSI';
const token = process.env.GH_TOKEN;
delete process.env.GH_TOKEN;
const web = 'http://127.0.0.1:3000';
const run = (bin, ...args) =>
  execFileSync(bin, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 60000,
  }).trim();
const git = (...args) => run('git', ...args);
const github = (path, body) =>
  fetch('https://api.github.com/repos/' + repo + path, {
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  });

async function read(url) {
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw Error();
  return r;
}

let step = 'preflight';
try {
  if (process.argv[2] !== '--production' || !token) throw Error();
  const version = await releaseProduction({
    main() {
      const sha = git('rev-parse', 'HEAD');
      const remote = git('remote', 'get-url', 'origin').replace(/\.git$/, '');
      if (
        ![
          'https://github.com/' + repo,
          'git@github.com:' + repo,
          'ssh://git@github.com/' + repo,
        ].includes(remote) ||
        git('branch', '--show-current') !== 'main' ||
        git('status', '--porcelain') ||
        git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== sha
      )
        throw Error();
      return sha;
    },
    activate() {
      step = 'service restart';
      run('sudo', '-n', 'systemctl', 'restart', 'csi-api', 'csi-web');
    },
    async ready(sha) {
      step = 'production readiness';
      for (let i = 0; i < 30; i++) {
        try {
          const api = await (await read('http://127.0.0.1:4000/api/health/ready')).json();
          const build = await (await read(web + '/version')).json();
          if (
            api.status === 'ready' &&
            api.database === 'connected' &&
            build.commit === sha.slice(0, 12)
          ) {
            const home = await read(web);
            await home.body?.cancel();
            step = 'main recheck';
            return;
          }
        } catch {
          /* services may still be starting */
        }
        await delay(2000);
      }
      throw Error();
    },
    now: () => new Date(),
    tags() {
      step = 'tag lookup';
      const tags = new Map();
      for (const line of git('ls-remote', '--tags', 'origin', 'refs/tags/v*').split('\n')) {
        const [sha, ref] = line.split(/\s+/);
        if (ref) tags.set(ref.slice('refs/tags/'.length).replace(/\^\{\}$/, ''), sha);
      }
      return tags;
    },
    async createTag(tag, sha) {
      step = 'tag creation';
      const r = await github('/git/refs', { ref: 'refs/tags/' + tag, sha });
      if (r.status === 422 || r.status === 409) return false;
      if (r.status !== 201) throw Error();
      return true;
    },
    async release(tag, sha) {
      step = 'GitHub release';
      await ensureRelease(github, tag, sha);
    },
    async record(metadata) {
      step = 'local release metadata';
      const file = 'apps/web/.next/csi-release.json';
      const temp = file + '.' + process.pid;
      await writeFile(temp, JSON.stringify(metadata), { flag: 'wx' });
      await rename(temp, file);
      const live = await (await read(web + '/version')).json();
      if (live.version !== metadata.version || live.commit !== metadata.commit.slice(0, 12))
        throw Error();
    },
  });
  console.log('Production release verified', version);
} catch {
  console.error('Production release stopped during ' + step + '. See the operations runbook.');
  process.exitCode = 1;
}
