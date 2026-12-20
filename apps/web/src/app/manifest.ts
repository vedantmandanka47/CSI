import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CSI GCET Student Branch',
    short_name: 'CSI GCET',
    description: 'Manage membership, attendance and committee work.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#102b53',
    icons: [192, 512].map((size) => ({
      src: '/app-icon/' + size,
      sizes: size + 'x' + size,
      type: 'image/png',
    })),
  };
}
