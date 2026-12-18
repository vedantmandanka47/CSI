import { describe, it, expect } from 'vitest';
import { verificationCode, membershipState } from '@/lib/member-records';
describe('Member records', () => {
  it('accepts the same Crockford aliases and separators as the verification service', () => {
    expect(verificationCode(' OiL2.abcd_efgh-5678 ')).toBe('0112ABCDEFGH5678');
    for (const bad of ['', '0123456789ABCDEU', '0123456789ABCDE/', '0123456789ABCDEFG'])
      expect(verificationCode(bad)).toBeNull();
  });
  it('requires active status and a future validity date', () => {
    const until = '2026-04-01T00:00:00Z';
    expect(membershipState('active', until, Date.parse(until))).toBe('expired');
    expect(membershipState('active', until, Date.parse(until) - 1)).toBe('active');
    expect(membershipState('inactive', until, 0)).toBe('inactive');
    expect(membershipState('active', '')).toBe('unavailable');
  });
});
