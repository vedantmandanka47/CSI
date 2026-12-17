import crypto from 'crypto';
import argon2 from 'argon2';

/**
 * DEP-03 & PRIV-13: Memory-hard Argon2id parameters
 * memoryCost: 64 MB (65536 KiB), timeCost: 3 iterations, parallelism: 1 thread
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/**
 * Generates a cryptographically secure 64-character hex string (256 bits of entropy)
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Computes a SHA-256 hash of a plain token string for database persistence
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Returns the host-only CSRF cookie name in production (`__Host-csi_csrf`)
 * and `csi_csrf` in non-HTTPS local/test environments.
 */
export function getCsrfCookieName(isProduction: boolean): string {
  return isProduction ? '__Host-csi_csrf' : 'csi_csrf';
}

/**
 * Compares two strings in constant time to prevent timing side-channels.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Issues an HMAC-SHA256 signed CSRF token (`<nonce>.<hmacHex>`) bound to CSRF_SECRET.
 */
export function signCsrfToken(secret: string, nonce: string = generateSecureToken()): string {
  const sig = crypto.createHmac('sha256', secret).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 signed CSRF token (`<nonce>.<hmacHex>`) using constant-time comparison.
 */
export function verifyCsrfToken(token: string, secret: string): boolean {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) {
    return false;
  }
  const nonce = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!nonce || !sig) {
    return false;
  }
  const expectedSig = crypto.createHmac('sha256', secret).update(nonce).digest('hex');
  return constantTimeEqual(sig, expectedSig);
}

