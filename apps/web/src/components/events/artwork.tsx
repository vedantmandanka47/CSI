'use client';
import Image from 'next/image';
import { useState } from 'react';
export function Artwork({ url, title }: { url?: string | null; title: string }) {
  const [failed, hide] = useState('');
  if (!url || failed === url || !/^\/api\/documents\/artwork\/[a-f0-9-]{36}$/.test(url))
    return null;
  return (
    <Image
      unoptimized
      alt={title + ' event artwork'}
      width={960}
      height={540}
      src={url}
      onError={() => hide(url)}
      className="h-auto max-h-96 w-full rounded-lg object-contain"
    />
  );
}
