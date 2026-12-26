import { Signer, SignPdf } from '@signpdf/signpdf';
import { pdflibAddPlaceholder } from '@signpdf/placeholder-pdf-lib';
import { extractSignature } from '@signpdf/utils';
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { BadRequestException } from '@nestjs/common';

export const fingerprint = (pdf: Buffer) => createHash('sha256').update(pdf).digest('hex');
function cms(args: string[], input: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    const child = execFile(
      'openssl',
      ['cms', ...args],
      { windowsHide: true, timeout: 10000, encoding: 'buffer', maxBuffer: 12 * 1024 * 1024 },
      (err, out) => (err ? reject(new Error('CMS operation failed')) : resolve(out)),
    );
    child.stdin?.on('error', reject);
    child.stdin?.end(input);
  });
}
class BranchSigner extends Signer {
  async sign(bytes: Buffer) {
    const key = process.env.CSI_PDF_KEY,
      cert = process.env.CSI_PDF_CERT;
    if (!key || !cert) throw Error('Signing credentials missing');
    return cms(
      [
        '-sign',
        '-binary',
        '-md',
        'sha256',
        '-outform',
        'DER',
        '-signer',
        cert,
        '-inkey',
        key,
        '-nosmimecap',
      ],
      bytes,
    );
  }
}
export async function verifyPdf(pdf: Buffer) {
  const trusted = process.env.CSI_PDF_TRUST;
  if (!trusted) throw Error('Missing trusted certificates');
  const { signature, signedData, ByteRange } = extractSignature(pdf) as {
    signature: string;
    signedData: Buffer;
    ByteRange: number[];
  };
  const [start, , offset = 0, size = 0] = ByteRange;
  if (start !== 0 || offset + size !== pdf.length) return false;
  const dir = await mkdtemp(join(tmpdir(), 'csi-cms-'));
  try {
    const file = join(dir, 'content.bin');
    await writeFile(file, signedData, { mode: 0o600 });
    // Ignore embedded certificates. Only the configured CSI signer bundle can supply the public key.
    await cms(
      [
        '-verify',
        '-binary',
        '-inform',
        'DER',
        '-content',
        file,
        '-nointern',
        '-certfile',
        trusted,
        '-noverify',
      ],
      Buffer.from(signature, 'binary'),
    );
    return true;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
export async function artwork(bytes: Buffer) {
  try {
    if (
      bytes.length > 8 * 1024 * 1024 ||
      bytes.subarray(0, 5).toString() !== '%PDF-' ||
      bytes.includes('/ByteRange')
    )
      throw Error();
    const doc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
    if (doc.getPageCount() < 1 || doc.getForm().getFields().length) throw Error();
    return doc;
  } catch {
    throw new BadRequestException(
      'Upload an unsigned, unencrypted PDF without form fields, up to 8 MB.',
    );
  }
}
export async function signPdf(bytes: Buffer) {
  const pdfDoc = await artwork(bytes);
  pdflibAddPlaceholder({
    pdfDoc,
    name: 'CSI GCET',
    contactInfo: '',
    location: 'GCET',
    reason: 'Participation ' + randomUUID(),
    widgetRect: [0, 0, 0, 0],
  });
  const pdf = await new SignPdf().sign(
    await pdfDoc.save({ useObjectStreams: false }),
    new BranchSigner(),
  );
  if (!(await verifyPdf(pdf))) throw Error('Signature verification failed');
  return pdf;
}
