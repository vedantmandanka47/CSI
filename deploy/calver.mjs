const pattern = /^v\d{4}\.(?:0[1-9]|1[0-2])\.[1-9]\d*$/;

export function chooseVersion(tags, sha, date) {
  const month = 'v' + date.toISOString().slice(0, 7).replace('-', '.') + '.';
  let highest = 0n;
  for (const [tag, target] of tags) {
    if (!pattern.test(tag)) continue;
    if (target === sha) return tag;
    if (tag.startsWith(month)) {
      const n = BigInt(tag.slice(month.length));
      if (n > highest) highest = n;
    }
  }
  return month + (highest + 1n);
}

// Re-read refs after competing tag creation. Never move or delete a tag.
export async function releaseProduction(io) {
  const sha = await io.main();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Missing main commit');
  await io.activate();
  await io.ready(sha);
  if ((await io.main()) !== sha) throw Error('main moved during activation');
  const date = io.now();
  for (let attempt = 0; attempt < 4; attempt++) {
    const tags = await io.tags();
    const version = chooseVersion(tags, sha, date);
    if (!tags.has(version) && !(await io.createTag(version, sha))) continue;
    if ((await io.tags()).get(version) !== sha) throw Error('Release tag mismatch');
    await io.release(version, sha);
    await io.record({ version, commit: sha });
    return version;
  }
  throw Error('Could not allocate a release tag');
}

export async function ensureRelease(github, tag, sha) {
  const existing = await github('/releases/tags/' + tag);
  if (existing.ok) {
    const found = await existing.json();
    if (found.draft || found.prerelease || found.tag_name !== tag) throw Error();
    return;
  }
  if (existing.status !== 404) throw Error();
  const r = await github('/releases', {
    tag_name: tag,
    name: tag,
    target_commitish: sha,
    generate_release_notes: true,
    draft: false,
    prerelease: false,
  });
  if (r.status !== 201) throw Error();
}
