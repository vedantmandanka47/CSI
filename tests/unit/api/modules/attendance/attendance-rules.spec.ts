import {
  canMark,
  rank,
  matches,
} from '../../../../../apps/api/src/modules/attendance/attendance-rules.js';
import { parseRoster } from '../../../../../apps/api/src/modules/attendance/roster-file.js';
import { csv, excel } from '../../../../../apps/api/src/common/utils/spreadsheet.js';
describe('attendance policy', () => {
  const roles = ['member', 'committee', 'subcore', 'core', 'treasurer', 'vp', 'president'];
  const ranks = [0, 1, 1, 2, 2, 3, 3];
  const allowed = [[], [0], [0, 1], [0, 1, 2, 3]];
  roles.forEach((actor, a) =>
    roles.forEach((subject, b) => {
      it(actor + ' checking ' + subject, () => {
        const x = rank(['member', actor]),
          y = rank([subject]);
        expect(x).toBe(ranks[a]);
        expect(y).toBe(ranks[b]);
        const permitted = (allowed[x] as number[]).includes(y);
        expect(canMark(x, y, false)).toBe(permitted);
        expect(canMark(x, y, false, true)).toBe(permitted && x >= 2);
        expect(canMark(x, y, true)).toBe(false);
        expect(canMark(x, y, true, true)).toBe(false);
      });
    }),
  );
  it('takes the highest appointment across committees', () => {
    expect(rank(['committee', 'treasurer', 'subcore'])).toBe(2);
    expect(rank(['core', 'vp', 'member'])).toBe(3);
    expect(rank(['mentor', 'faculty'])).toBe(0);
  });
  it.each(['csv', 'xlsx'])(
    'imports %s without storing raw addresses and requires both supplied identifiers',
    async (ext) => {
      const rows = [
        ['Email', 'Enrollment No'],
        ['Test@example.org', '0012'],
      ];
      const data = (ext === 'csv' ? csv(rows) : excel(rows)).toString('base64');
      const { identities } = await parseRoster('event', 'list.' + ext, data);
      expect(JSON.stringify(identities)).not.toContain('@');
      expect(matches(identities, 'event', 'test@example.org', '0012')).toBe(true);
      expect(matches(identities, 'event', 'test@example.org', '0013')).toBe(false);
      expect(matches(identities, 'other', 'test@example.org', '0012')).toBe(false);
    },
  );
  it.each([
    'name\nAlice',
    'email\ninvalid',
    'email\nx@example.org\nX@example.org',
    'enrollment\n=SUM(A1)',
  ])('rejects invalid and duplicate identifiers %s', async (value) => {
    await expect(
      parseRoster('event', 'list.csv', Buffer.from(value).toString('base64')),
    ).rejects.toThrow();
  });
});
