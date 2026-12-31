import { headers } from 'next/headers';
export async function StructuredData({ value }: { value: unknown }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  // The browser retains script.nonce but exposes an empty attribute during hydration.
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, '\\u003c') }}
    />
  );
}
