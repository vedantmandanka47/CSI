import { describe, expect, it } from 'vitest';
import { RoleCode } from '@csi/shared';
import { driveState, interval, localInput } from '@/lib/schedule';
import { workspaceRights } from '@/lib/workspace';

describe('Administrative scheduling', () => {
  it('preserves local wall time through editing and rejects empty or reversed windows', () => {
    const form = new FormData();
    const start = new Date(2026, 6, 10, 11, 30);
    start.setSeconds(59);
    form.set('start', localInput(start, true));
    expect(() => interval(form)).toThrow();
    form.set('end', localInput(start));
    expect(() => interval(form)).toThrow();
    form.set('end', '2026-07-10T10:30');
    expect(() => interval(form)).toThrow();
    form.set('end', '2026-07-10T12:30');
    expect(interval(form).start).toBe(start.toISOString());
  });

  it('matches public drive availability at both boundaries and honors the switch', () => {
    const drive = {
      is_open: true,
      opens_at: new Date(10).toISOString(),
      closes_at: new Date(20).toISOString(),
    };
    expect([9, 10, 20, 21].map((now) => driveState(drive, now))).toEqual([
      'Scheduled',
      'Open',
      'Open',
      'Ended',
    ]);
    expect(driveState({ ...drive, is_open: false }, 15)).toBe('Disabled');
  });
});

describe('Committee controls', () => {
  it.each([
    ['committee', false, false, false],
    [RoleCode.SUBCORE, false, false, false],
    [RoleCode.CORE, false, true, true],
    [RoleCode.ADMIN, true, true, true],
  ] as const)('%s review and ownership', (roleCode, isExecutive, review, remove) => {
    const rights = workspaceRights({ roleCode, isExecutive }, 'owner');
    expect(rights.canReview).toBe(review);
    expect(rights.canDelete('owner')).toBe(true);
    expect(rights.canDelete('another')).toBe(remove);
  });
});
