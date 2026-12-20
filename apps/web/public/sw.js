// Never cache authenticated responses, HTML, downloads or API data.
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-store' }).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>CSI GCET offline</title><main style="font:1rem system-ui;margin:12vh auto;padding:1rem;max-width:32rem"><h1>CSI GCET is offline</h1><p>Reconnect to view your private records.</p><a href="/dashboard">Try again</a></main>',
          {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
          },
        ),
    ),
  );
});
