import { BadRequestException, StreamableFile } from '@nestjs/common';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { strToU8, zipSync } from 'fflate';
import type { Statement } from './finance-ledger.js';

type Table = (string | number)[][];
const labels = {
  opening: 'Opening balance',
  membership: 'Approved membership',
  reserved: 'Reserved fees',
  refunded: 'Refunded fees',
  pledged: 'Sponsor commitments',
  received: 'Sponsor receipts',
  income: 'Other income',
  expenses: 'Expenses',
  adjustments: 'Net adjustments',
  available: 'Available balance',
} as const;
export function table(s: Statement): Table {
  return [
    ['CSI GCET', s.label, 'INR'],
    ...Object.entries(labels).map(([key, label]) => [label, s[key as keyof typeof labels] / 100]),
    [],
    [
      'Date (UTC)',
      'Type',
      'Description',
      'Event',
      'Amount INR',
      'Net INR',
      'State',
      'Entry',
      'Original',
    ],
    ...s.rows.map((r) => [
      r.date.slice(0, 10),
      r.kind,
      r.description,
      r.event,
      r.paise / 100,
      r.effect / 100,
      r.state,
      r.id,
      r.originalId,
    ]),
  ];
}
const text = (v: string | number) => (typeof v === 'number' ? v.toFixed(2) : v);
function csv(rows: Table) {
  return Buffer.from(
    '\uFEFF' +
      rows
        .map((row) =>
          row
            .map((v) =>
              typeof v === 'number'
                ? text(v)
                : '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"',
            )
            .join(','),
        )
        .join('\r\n'),
  );
}
const xml = (v: string) =>
  v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function excel(rows: Table) {
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const link = (name: string, target: string) =>
    strToU8(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${name}" Target="${target}"/></Relationships>`,
    );
  const cells = rows
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map((v, j) => {
            const ref = String.fromCharCode(65 + j) + (i + 1);
            return typeof v === 'number'
              ? `<c r="${ref}"><v>${text(v)}</v></c>`
              : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
          })
          .join('') +
        '</row>',
    )
    .join('');
  return Buffer.from(
    zipSync({
      '[Content_Types].xml': strToU8(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      ),
      '_rels/.rels': link('officeDocument', 'xl/workbook.xml'),
      'xl/workbook.xml': strToU8(
        `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Branch finances" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
      'xl/_rels/workbook.xml.rels': link('worksheet', 'worksheets/sheet1.xml'),
      'xl/worksheets/sheet1.xml': strToU8(
        `<worksheet xmlns="${main}"><cols><col min="1" max="7" width="26" customWidth="1"/><col min="8" max="9" width="42" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`,
      ),
    }),
  );
}
async function pdf(rows: Table) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([842, 595]),
    y = 550;
  const ink = rgb(0.07, 0.18, 0.32);
  function draw(value: string, x: number, size = 10, strong = false) {
    page.drawText(value.replace(/[^\x20-\x7E]/gu, '?'), {
      x,
      y,
      size,
      font: strong ? bold : regular,
      color: ink,
    });
  }
  function heading() {
    draw('CSI GCET   /   BRANCH FINANCES     INR', 32, 14, true);
    draw('Page ' + doc.getPageCount(), 755);
    y -= 25;
    draw(String(rows[0]?.[1]).slice(0, 95), 32, 11);
    y -= 26;
  }
  heading();
  const columns = [32, 104, 185, 380, 531, 624, 715];
  const header = Object.keys(labels).length + 2;
  function line(row: (string | number)[], strong: boolean) {
    row
      .slice(0, 7)
      .forEach((v, j) =>
        draw(text(v).slice(0, [12, 14, 32, 23, 16, 16, 14][j]), columns[j]!, 9, strong),
      );
    y -= 17;
  }
  rows.slice(1).forEach((row, i) => {
    if (i < header - 1) {
      if (row.length) {
        draw(String(row[0]), 32, 11, i === header - 3);
        draw(text(row[1]!), 260, 11, true);
      }
      y -= 18;
      return;
    }
    if (y < 72) {
      page = doc.addPage([842, 595]);
      y = 550;
      heading();
      line(rows[header]!, true);
    }
    line(row, i === header - 1);
    if (i >= header) {
      draw('Entry ' + row[7] + (row[8] ? '    Original ' + row[8] : ''), 32, 8);
      y -= 18;
    }
  });
  return Buffer.from(await doc.save());
}
export async function renderReport(statement: Statement, format: string) {
  const rows = table(statement);
  const mime =
    format === 'csv'
      ? 'text/csv; charset=utf-8'
      : format === 'xlsx'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : format === 'pdf'
          ? 'application/pdf'
          : null;
  if (!mime) throw new BadRequestException('Choose CSV, XLSX or PDF.');
  const bytes = format === 'csv' ? csv(rows) : format === 'xlsx' ? excel(rows) : await pdf(rows);
  return new StreamableFile(bytes, {
    type: mime,
    disposition: 'attachment; filename="csi-finance.' + format + '"',
  });
}
