import { PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import readXlsxFile from 'read-excel-file/node';
import { z } from 'zod';
import { cardsSchema, type Cards } from './directory.js';
import { portrait, cropSchema } from './portrait.js';

// Explicit local bootstrap. No update path, including after the directory is emptied.
export async function importTeam(db: PrismaClient, book: string, manifest: string) {
  if (await db.publicTeam.findUnique({ where: { id: 1 } }))
    return 'Directory already initialized. No changes.';
  const photos = z
    .record(z.string(), z.object({ file: z.string(), crop: cropSchema }))
    .parse(JSON.parse(await readFile(manifest, 'utf8')));
  const rows = (await readXlsxFile(book)).slice(3);
  const cards: Cards = [];
  const images = new Map<string, { id: string; data: Uint8Array }>();
  const groups = ['Leadership'];
  for (const row of rows) {
    const name = String(row[1] ?? '')
      .trim()
      .toLowerCase()
      .replace(/\b[a-z]/g, (s) => s.toUpperCase());
    const area = String(row[5]).trim();
    const title = String(row[6]).trim().toLowerCase().replace('precident', 'president');
    const position = (
      {
        president: 'President',
        'vice president': 'Vice President',
        treasurer: 'Treasurer',
        mentor: 'Mentor',
        head: 'Head',
        executive: 'Executive',
      } as Record<string, string>
    )[title];
    if (!name || !position) throw new Error('Unexpected spreadsheet row');
    const committee =
      title === 'mentor'
        ? 'Mentors'
        : ['head', 'executive'].includes(title)
          ? area === 'Logistics'
            ? 'Logistics & Operations'
            : area === 'Documentation'
              ? 'Content & Documentation'
              : area
          : 'Leadership';
    if (committee !== 'Mentors' && !groups.includes(committee)) groups.push(committee);
    const previous = cards.find((c) => c.name === name && c.committee === committee);
    if (previous) {
      if (committee !== 'Leadership') throw new Error('Duplicate committee listing');
      previous.position += ' & ' + position;
      continue;
    }
    const source = photos[name];
    if (source && !images.has(name)) {
      if (basename(source.file) !== source.file) throw new Error('Expected a local filename');
      const bytes = await readFile(join(dirname(book), source.file));
      const { data } = await portrait(bytes, source.crop);
      images.set(name, { id: randomUUID(), data: new Uint8Array(data) });
    }
    cards.push({
      id: randomUUID(),
      name,
      committee,
      position,
      photoId: images.get(name)?.id ?? null,
    });
  }
  groups.push('Mentors');
  cards.sort((a, b) => groups.indexOf(a.committee) - groups.indexOf(b.committee));
  if (!cards.length) throw new Error('Empty roster');
  cardsSchema.parse(cards);
  if (images.size !== Object.keys(photos).length) throw new Error('Unmatched photo entries');
  await db.$transaction(async (tx) => {
    await tx.publicTeam.create({ data: { id: 1, revision: 1, cards } });
    await tx.teamPhoto.createMany({ data: [...images.values()] });
    await tx.auditLog.create({
      data: {
        action: 'PUBLIC_TEAM_IMPORTED',
        targetType: 'public_team',
        afterJson: { revision: 1, cards },
      },
    });
  });
  return 'Imported ' + cards.length + ' cards and ' + images.size + ' images.';
}

if (require.main === module) {
  if (
    !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).hostname !== '127.0.0.1' ||
    process.argv.length !== 4
  )
    throw new Error('Provide a local database, workbook and private crop manifest');
  const db = new PrismaClient();
  importTeam(db, process.argv[2]!, process.argv[3]!)
    .then(console.log)
    .catch(() => {
      console.error('Import aborted. Check the workbook, manifest and database.');
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}
