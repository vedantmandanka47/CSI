import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  // Web manifests require concrete colors, so resolve the CSS tokens at build time.
  const tokens = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
  function color(name: string) {
    const value = tokens.match(new RegExp('--color-' + name + ':\\s*([^;]+);'))?.[1];
    if (!value) throw new Error('Missing manifest color ' + name);
    return value.trim();
  }
  return {
    name: 'CSI GCET Student Branch',
    short_name: 'CSI GCET',
    description: 'Manage membership, attendance and committee work.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: color('surface'),
    theme_color: color('app-theme'),
    icons: [192, 512].map((size) => ({
      src: '/app-icon/' + size,
      sizes: size + 'x' + size,
      type: 'image/png',
    })),
  };
}
