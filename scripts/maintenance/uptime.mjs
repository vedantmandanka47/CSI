// Run on an independent host. Never relay response contents or exception messages.
const { PUBLIC_APP_URL, CSI_ALERT_WEBHOOK } = process.env;
if (!PUBLIC_APP_URL?.startsWith('https://') || !CSI_ALERT_WEBHOOK?.startsWith('https://'))
  throw Error('Set HTTPS site and alert endpoint');
const origin = new URL(PUBLIC_APP_URL).origin;
const probe = async (path) => {
  try {
    const r = await fetch(origin + path, { signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (!r.ok) return false;
    if (path === '/') {
      await r.body?.cancel();
      return true;
    }
    return (await r.json()).status === 'ready';
  } catch {
    return false;
  }
};
const [web, api] = await Promise.all(['/', '/api/health/ready'].map(probe));
const test = process.argv.includes('--test');
if (test || !web || !api) {
  const ok = await fetch(CSI_ALERT_WEBHOOK, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ service: 'csi', event: test ? 'test' : 'unavailable', web, api }),
  })
    .then((r) => r.ok)
    .catch(() => false);
  if (!ok) throw Error('Alert delivery failed');
  if (!web || !api) process.exitCode = 1;
}
