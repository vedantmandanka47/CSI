import { AmbientMotion } from '@/components/ambient-motion';
import { SiteMotion } from '@/components/site-motion';
import { Preloader } from '@/components/preloader';
import '@/styles/preloader.css';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import '@fontsource-variable/roboto-mono';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/dm-sans';
import { AuthProvider } from '@/components/auth-context';
import { SiteChrome } from '@/components/site-chrome';
import '@/styles/globals.css';
import '@/styles/navigation.css';
import '@/styles/pages.css';
import '@/styles/motion.css';
import '@/styles/interaction.css';

// Next must render the scripts with this request's CSP nonce.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  // Only explicitly public routes opt in to indexing. Never publish credential URLs.
  icons: { icon: '/brand/csi-logo.png', apple: '/app-icon/180' },
  robots: { index: false, follow: false },
  title: 'CSI GCET SB — Computer Society of India GCET Student Branch',
  description: 'Official web platform of Computer Society of India Student Branch at GCET.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(()=>{let mode;try{mode=localStorage.getItem('csi:theme')}catch{}document.documentElement.dataset.theme=mode==='light'||mode==='dark'?mode:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()`,
          }}
        />
      </head>
      <body className="min-h-screen bg-bg text-text font-sans antialiased selection:bg-accent selection:text-accent-foreground">
        <Preloader />
        <SiteMotion />
        <AmbientMotion />
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
