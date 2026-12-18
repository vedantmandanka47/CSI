import type { Metadata } from 'next';
import { Roboto_Mono, Space_Grotesk, DM_Sans } from 'next/font/google';
import { AuthProvider } from '@/components/auth-context';
import { SiteChrome } from '@/components/site-chrome';
import '@/styles/globals.css';

const robotoMono = Roboto_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-roboto-mono',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-space-grotesk',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-dm-sans',
});

export const metadata: Metadata = {
  // Only explicitly public routes opt in to indexing. Never publish credential URLs.
  robots: { index: false, follow: false },
  title: 'CSI GCET SB — Computer Society of India GCET Student Branch',
  description: 'Official web platform of Computer Society of India Student Branch at GCET.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${robotoMono.variable} ${spaceGrotesk.variable} ${dmSans.variable}`}
    >
      <body className="min-h-screen bg-bg text-text font-sans antialiased selection:bg-accent selection:text-white">
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}

