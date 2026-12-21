import { BadRequestException } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import readXlsxFile from 'read-excel-file/node';
import { unzipSync } from 'fflate';
import { z } from 'zod';
import { fingerprint, Identity } from './attendance-rules.js';

function invalid(message: string): never {
  throw new BadRequestException(message);
}
export async function parseRoster(event: string, filename: string, base64: string) {
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > 2 * 1024 * 1024)
    invalid('Choose a CSV or XLSX file up to 2 MB.');
  let rows: unknown[][];
  try {
    if (/\.xlsx$/i.test(filename)) {
      let expanded = 0,
        parts = 0;
      unzipSync(bytes, {
        filter: (file) => {
          if ((expanded += file.originalSize) > 16 * 1024 * 1024 || ++parts > 500)
            invalid('The workbook is too large.');
          return false;
        },
      });
      rows = await readXlsxFile(bytes);
    } else if (/\.csv$/i.test(filename)) {
      rows = parse(bytes, {
        bom: true,
        trim: true,
        skip_empty_lines: true,
        max_record_size: 16000,
      });
    } else invalid('Choose CSV or XLSX.');
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    invalid('Cannot read spreadsheet. Use a single header row and consistent columns.');
  }
  if (rows.length < 2 || rows.length > 5001)
    invalid('Include between 1 and 5,000 rows after the header.');
  const headers = rows[0]!.map((v) =>
    String(v ?? '')
      .trim()
      .toLowerCase()
      .replace(/[ _-]/g, ''),
  );
  const email = headers.findIndex((v) => ['email', 'emailaddress'].includes(v));
  const enrollment = headers.findIndex((v) =>
    ['enrollment', 'enrollmentno', 'enrollmentnumber', 'enrolment'].includes(v),
  );
  if (email < 0 && enrollment < 0) invalid('Include an email or enrollment column.');
  const seen = new Set<string>(),
    identities: Identity[] = [],
    sample: { email: string; enrollment: string }[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!,
      mail = String(row[email] ?? '')
        .trim()
        .toLowerCase(),
      number = String(row[enrollment] ?? '')
        .trim()
        .toLowerCase();
    if (
      (!mail && !number) ||
      (mail && !z.string().email().max(254).safeParse(mail).success) ||
      (number && !/^[a-z0-9-]{1,50}$/.test(number))
    )
      invalid('Check email or enrollment on row ' + (i + 1) + '.');
    const item: Identity = {};
    if (mail) item.email = fingerprint(event, mail);
    if (number) item.enrollment = fingerprint(event, number);
    for (const key of Object.values(item)) {
      if (seen.has(key)) invalid('Duplicate identifier on row ' + (i + 1) + '.');
      seen.add(key);
    }
    identities.push(item);
    if (sample.length < 5) sample.push({ email: mail, enrollment: number });
  }
  return {
    identities,
    sample,
    count: identities.length,
    digest: fingerprint(event, JSON.stringify(identities)),
  };
}
