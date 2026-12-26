import { ImageResponse } from 'next/og';
import { createElement } from 'react';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-static';
export function generateStaticParams() {
  return [{ size: '180' }, { size: '192' }, { size: '512' }];
}
export async function GET(_request: Request, context: { params: Promise<{ size: string }> }) {
  const size = Number((await context.params).size);
  if (![180, 192, 512].includes(size)) return new Response(null, { status: 404 });
  const logo = await readFile(path.join(process.cwd(), 'public/brand/csi-logo.png')).catch(() =>
    readFile(path.join(process.cwd(), 'apps/web/public/brand/csi-logo.png')),
  );
  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          display: 'flex',
          background: 'white',
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      createElement('img', {
        src: 'data:image/png;base64,' + logo.toString('base64'),
        width: size * 0.85,
        height: size * 0.85,
        alt: 'CSI',
      }),
    ),
    { width: size, height: size },
  );
}
