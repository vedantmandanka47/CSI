import {
  achievements,
  reportLines,
} from '../../../../../apps/api/src/modules/dashboard/achievements.js';
describe('member achievement reports', () => {
  it('uses the campus date and preserves announced labels', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([
        {
          id: 'one',
          title: 'Lab',
          startsAt: new Date('2026-12-31T19:00:00Z'),
          skills: [' C++ ', 'C++', '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0', ''],
        },
      ]);
    const report = await achievements(
      { event: { findMany } } as unknown as Parameters<typeof achievements>[0],
      'owner',
    );
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          attendanceRecords: {
            some: { subjectType: 'member', subjectId: 'owner', status: 'verified' },
          },
        },
      }),
    );
    expect(report).toEqual([
      {
        id: 'one',
        title: 'Lab',
        date: '01 Jan 2027',
        skills: ['C++', '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0'],
      },
    ]);
  });
  it('handles an empty report and legacy events without skills', () => {
    expect(reportLines([])).toContain('Events attended · 0');
    expect(
      reportLines([{ id: 'old', title: 'Legacy', date: '01 Jan 2025', skills: [] }]),
    ).toContain('Skills covered by the event · None announced');
  });
});
