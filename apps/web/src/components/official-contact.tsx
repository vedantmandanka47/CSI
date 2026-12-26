import React from 'react';

const address = process.env.NEXT_PUBLIC_CSI_CONTACT?.trim();

export function OfficialContact({ subject, footer = false }: { subject: string; footer?: boolean }) {
  if (!address || !/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(address)) return null;

  const link = (
    <a
      className="inline-flex min-h-11 max-w-full items-center break-all text-sm font-semibold text-primary underline"
      href={`mailto:${address}?subject=${encodeURIComponent(subject)}`}
    >
      {address}
    </a>
  );
  return footer ? <li>{link}</li> : <p>{subject} — {link}</p>;
}
