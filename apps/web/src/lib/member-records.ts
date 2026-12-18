import { CROCKFORD_BASE32_REGEX } from '@csi/shared';

export function verificationCode(raw: string) {
  const code = raw
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');
  return CROCKFORD_BASE32_REGEX.test(code) ? code : null;
}

export function memberDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : 'Date unavailable';
}

export function membershipState(status: string, until: string, now = Date.now()) {
  if (status !== 'active') return status;
  const expiry = Date.parse(until);
  if (!Number.isFinite(expiry)) return 'unavailable';
  return expiry <= now ? 'expired' : 'active';
}
