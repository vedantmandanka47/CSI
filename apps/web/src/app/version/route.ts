import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sha = process.env.CSI_BUILD_COMMIT ?? '';
  const commit = /^[a-f0-9]{40}$/.test(sha) ? sha.slice(0, 12) : null;
  let version: string | null = null;
  try {
    const release = JSON.parse(
      await readFile(join(process.cwd(), '.next', 'csi-release.json'), 'utf8'),
    );
    if (
      commit &&
      release.commit === sha &&
      typeof release.version === 'string' &&
      /^v\d{4}\.(0[1-9]|1[0-2])\.[1-9]\d*$/.test(release.version)
    ) {
      version = release.version;
    }
  } catch {
    // Unreleased builds and missing metadata must never disclose filesystem details.
  }
  return Response.json({ version, commit }, { headers: { 'Cache-Control': 'no-store' } });
}
