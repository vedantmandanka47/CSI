import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../scripts/maintenance/uptime.mjs', import.meta.url), 'utf8');
const site = 'https://portal.invalid';
const receiver = 'https://alerts.invalid';
async function exercise({ testMode = false, web = true, ready = true, deliver = true, endpoint = receiver } = {}) {
  const calls = [];
  const process = {
    env: { PUBLIC_APP_URL: site, CSI_ALERT_WEBHOOK: endpoint },
    argv: testMode ? ['--test'] : [],
  };
  const fetch = async (url, options) => {
    calls.push({ url, options });
    if (url === site + '/') {
      if (!web) throw Error('Synthetic diagnostic');
      return { ok: true };
    }
    if (url === site + '/api/health/ready') {
      return { ok: true, json: async () => ({ status: ready ? 'ready' : 'offline', detail: 'Synthetic diagnostic' }) };
    }
    return { ok: deliver };
  };
  await runInNewContext('(async () => {' + source + '\n})()', { process, fetch, URL, AbortSignal });
  assert.deepEqual(calls.slice(0, 2).map((c) => c.url), [site + '/', site + '/api/health/ready']);
  for (const { options } of calls) assert.equal(options.redirect, 'error');
  assert.equal(calls.length, testMode || !web || !ready ? 3 : 2);
  if (calls.length === 3) {
    assert.equal(calls[2].url, receiver);
    assert.equal(calls[2].options.method, 'POST');
    assert.deepEqual(JSON.parse(calls[2].options.body), {
      service: 'csi', event: testMode ? 'test' : 'unavailable', web, api: ready,
    });
  }
  assert.equal(process.exitCode ?? 0, web && ready ? 0 : 1);
}
test('healthy probes are quiet', () => exercise());
test('test alert contains only fixed labels and health flags', () => exercise({ testMode: true }));
test('homepage errors stay private', () => exercise({ web: false }));
test('readiness failure triggers an alert', () => exercise({ ready: false }));
test('delivery failure is visible to the scheduler', () =>
  assert.rejects(exercise({ testMode: true, deliver: false }), /Alert delivery failed/));
test('insecure endpoint is refused', () =>
  assert.rejects(exercise({ endpoint: 'http://alerts.invalid' }), /Set HTTPS/));
