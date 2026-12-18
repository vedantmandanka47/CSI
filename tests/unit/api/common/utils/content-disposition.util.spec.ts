import { buildContentDispositionHeader } from '../../../../../apps/api/src/common/utils/content-disposition.util.js';

describe('buildContentDispositionHeader (TASK-033 / F40)', () => {
  it('formats standard ASCII attachment and inline headers with RFC 5987 filename*', () => {
    expect(buildContentDispositionHeader('report-2026.pdf')).toBe(
      'attachment; filename="report-2026.pdf"; filename*=UTF-8\'\'report-2026.pdf',
    );
    expect(buildContentDispositionHeader('certificate-preview.pdf', 'inline')).toBe(
      'inline; filename="certificate-preview.pdf"; filename*=UTF-8\'\'certificate-preview.pdf',
    );
  });

  it('strips CR/LF and ASCII control characters to prevent HTTP header injection', () => {
    const header = buildContentDispositionHeader("evil\r\nX-Injected: true\x00.pdf");
    expect(header.includes('\r') || header.includes('\n') || header.includes('\0')).toBe(false);
    expect(header).toBe(
      'attachment; filename="evilX-Injected: true.pdf"; filename*=UTF-8\'\'evilX-Injected%3A%20true.pdf',
    );
  });

  it('sanitizes quotes, semicolons, and path separators in ASCII fallback', () => {
    const header = buildContentDispositionHeader('a"b;c\\d/e.pdf');
    expect(header).toBe(
      'attachment; filename="a_b_c_d_e.pdf"; filename*=UTF-8\'\'a%22b%3Bc_d_e.pdf',
    );
  });

  it('transliterates/replaces non-ASCII characters in fallback while preserving UTF-8 in filename*', () => {
    const header = buildContentDispositionHeader('résumé-प्रमाणपत्र.pdf');
    expect(header).toContain('filename="resume-__________.pdf"');
    expect(header).toContain("filename*=UTF-8''r%C3%A9sum%C3%A9-%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%AE%E0%A4%BE%E0%A4%A3%E0%A4%AA%E0%A4%A4%E0%A5%8D%E0%A4%B0.pdf");
  });

  it('percent-encodes RFC 5987 reserved characters (!, \', (, ), *)', () => {
    const header = buildContentDispositionHeader("file!(1)*'test'.pdf");
    expect(header).toBe(
      'attachment; filename="file!(1)*\'test\'.pdf"; filename*=UTF-8\'\'file%21%281%29%2A%27test%27.pdf',
    );
  });

  it('falls back to "download" when filename is empty or only control characters', () => {
    expect(buildContentDispositionHeader('')).toBe(
      'attachment; filename="download"; filename*=UTF-8\'\'download',
    );
    expect(buildContentDispositionHeader('\r\n\t\x00')).toBe(
      'attachment; filename="download"; filename*=UTF-8\'\'download',
    );
  });
});
