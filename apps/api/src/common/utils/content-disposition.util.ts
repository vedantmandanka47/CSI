/**
 * Builds an RFC 6266 / RFC 5987 compliant Content-Disposition header value.
 * Prevents HTTP header injection (CR/LF and control chars), sanitizes the
 * quoted ASCII fallback `filename="..."`, and encodes the full UTF-8 filename
 * via `filename*=UTF-8''...`.
 */
export function buildContentDispositionHeader(
  filename: string,
  disposition: 'attachment' | 'inline' = 'attachment',
): string {
  // 1. Strip ASCII control characters (including CR, LF, NUL) and path separators
  const cleaned = filename
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/[/\\]+/g, '_')
    .trim();

  const normalized = cleaned.length > 0 ? cleaned : 'download';

  // 2. Build ASCII-only quoted-string fallback (strip/replace quotes, semicolons, and non-ASCII)
  const asciiDecomposed = normalized.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const asciiSafe = asciiDecomposed
    .replace(/["\\;]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim();
  const asciiFallback = asciiSafe.length > 0 ? asciiSafe : 'download';

  // 3. Encode full UTF-8 filename per RFC 5987 (attr-char)
  const utf8Encoded = encodeURIComponent(normalized).replace(
    /['()*!]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`;
}
