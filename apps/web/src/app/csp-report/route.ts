// Reports can contain reset links and document fragments. Count arrivals only.
let last = 0;
export async function POST(request: Request) {
  const type = request.headers.get('content-type')?.split(';')[0];
  if (type !== 'application/csp-report' && type !== 'application/reports+json')
    return new Response(null, { status: 415 });
  if (Number(request.headers.get('content-length')) > 16384)
    return new Response(null, { status: 413 });
  await request.body?.cancel();
  if (Date.now() - last >= 60000) {
    last = Date.now();
    console.warn('Browser reported a content security policy violation.');
  }
  return new Response(null, { status: 204 });
}
