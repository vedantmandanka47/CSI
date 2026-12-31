import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseVersion, ensureRelease, releaseProduction } from '../deploy/calver.mjs';

const sha = 'a'.repeat(40);
const other = 'b'.repeat(40);
const date = new Date('2026-12-31T23:59:59Z');

function fixture() {
  const tags = new Map();
  const calls = [];
  return {
    calls,
    refs: tags,
    main: () => sha,
    activate: () => calls.push('restart'),
    ready: (commit) => {
      assert.equal(commit, sha);
      calls.push('ready');
    },
    tags: () => new Map(tags),
    now: () => date,
    createTag(tag, commit) {
      calls.push('tag');
      tags.set(tag, commit);
      return true;
    },
    release(tag, commit) {
      assert.equal(tags.get(tag), commit);
      calls.push('release');
    },
    record(data) {
      assert.deepEqual(data, { version: 'v2026.12.1', commit: sha });
      calls.push('record');
    },
  };
}
test('UTC month, numeric sequence and yearly reset ignore unrelated tags', () => {
  const tags = new Map(
    ['v2026.12.9', 'v2026.12.10', 'v2026.12.011', 'v2026.12.99-beta', 'v2026.11.21'].map((t) => [
      t,
      other,
    ]),
  );
  assert.equal(chooseVersion(tags, sha, date), 'v2026.12.11');
  assert.equal(chooseVersion(tags, sha, new Date('2027-01-01T00:00:00Z')), 'v2027.01.1');
});
test('deployment readiness precedes tag, release and metadata', async () => {
  const io = fixture();
  assert.equal(await releaseProduction(io), 'v2026.12.1');
  assert.deepEqual(io.calls, ['restart', 'ready', 'tag', 'release', 'record']);
});
for (const phase of ['main', 'activate', 'ready', 'release']) {
  test('fail closed during ' + phase, async () => {
    const io = fixture();
    io[phase] = () => {
      throw Error('simulated failure');
    };
    await assert.rejects(releaseProduction(io), /simulated failure/);
    assert.equal(io.refs.size, phase === 'release' ? 1 : 0);
    assert.ok(!io.calls.includes('record'));
  });
}
test('a moving main cannot be tagged', async () => {
  const io = fixture();
  io.main = () => (io.calls.length ? other : sha);
  await assert.rejects(releaseProduction(io), /main moved/);
  assert.equal(io.refs.size, 0);
});
test('a partial release retries the existing tag across UTC month boundaries', async () => {
  const io = fixture();
  io.refs.set('v2026.12.1', sha);
  io.now = () => new Date('2027-01-05Z');
  await releaseProduction(io);
  assert.deepEqual(io.calls, ['restart', 'ready', 'release', 'record']);
});
test('concurrent allocation never moves a competing tag', async () => {
  const io = fixture();
  const create = io.createTag;
  io.createTag = (tag, commit) => {
    if (!io.refs.size) {
      io.refs.set(tag, other);
      return false;
    }
    return create(tag, commit);
  };
  io.record = ({ version }) => assert.equal(version, 'v2026.12.2');
  await releaseProduction(io);
  assert.equal(io.refs.get('v2026.12.1'), other);
  assert.equal(io.refs.get('v2026.12.2'), sha);
});

test('GitHub publication pins the deployed commit and requests generated notes', async () => {
  const calls = [];
  const github = async (path, body) => {
    calls.push([path, body]);
    return new Response(null, { status: body ? 201 : 404 });
  };
  const tag = 'v2026.12.1';
  await ensureRelease(github, tag, sha);
  assert.deepEqual(calls, [
    ['/releases/tags/' + tag, undefined],
    [
      '/releases',
      {
        tag_name: tag,
        name: tag,
        target_commitish: sha,
        generate_release_notes: true,
        draft: false,
        prerelease: false,
      },
    ],
  ]);
});
test('published releases are reused and failed lookups never trigger publication', async () => {
  const tag = 'v2026.12.1';
  const github = async (path, body) => {
    assert.equal(body, undefined);
    return Response.json({ tag_name: tag, draft: false, prerelease: false });
  };
  await ensureRelease(github, tag, sha);
  await assert.rejects(ensureRelease(async () => new Response(null, { status: 403 }), tag, sha));
});
