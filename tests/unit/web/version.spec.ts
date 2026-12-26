import { afterEach, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { GET } from '@/app/version/route';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));
const commit = '1234567890abcdef1234567890abcdef12345678';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it('returns only the matching release and abbreviated build commit', async () => {
  vi.stubEnv('CSI_BUILD_COMMIT', commit);
  vi.mocked(readFile).mockResolvedValue(
    JSON.stringify({ commit, version: 'v2026.09.11', extra: 'discard' }),
  );
  const response = await GET();
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(await response.json()).toEqual({ version: 'v2026.09.11', commit: commit.slice(0, 12) });
});

it.each([
  'not JSON',
  JSON.stringify({ commit: 'b'.repeat(40), version: 'v2026.12.1' }),
  JSON.stringify({ commit, version: 'v2026.13.1' }),
  JSON.stringify({ commit, version: 'v2026.01.0' }),
  JSON.stringify({ commit, version: 'wrong-format' }),
])('ignores malformed or stale release metadata', async (value) => {
  vi.stubEnv('CSI_BUILD_COMMIT', commit);
  vi.mocked(readFile).mockResolvedValue(value);
  expect(await (await GET()).json()).toEqual({ version: null, commit: commit.slice(0, 12) });
});

it('never returns a read error or invalid build identifier', async () => {
  vi.stubEnv('CSI_BUILD_COMMIT', 'invalid');
  vi.mocked(readFile).mockRejectedValue(new Error('synthetic read error'));
  expect(await (await GET()).json()).toEqual({ version: null, commit: null });
});
