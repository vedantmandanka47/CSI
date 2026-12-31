import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const source = fileURLToPath(new URL('../../../apps/web/src/', import.meta.url));

function violations(line: string) {
  const sizes = line.matchAll(/(?:text-\[|font-size:\s*)([\d.]+)(px|rem)/g);
  const small = [...sizes].some(([, value, unit]) => Number(value) < (unit === 'px' ? 12 : 0.75));
  const elevation = /(?:^|[\s:'"`])(?:(?:drop-)?shadow|backdrop-blur)(?!-none\b)(?:-|\b)/.test(line);
  return small || elevation;
}

describe('Material design rules', () => {
  it.each(['text-[10px]', 'lg:text-[0.7rem]', 'font-size: 11px', 'hover:shadow-md', 'backdrop-blur-sm', 'drop-shadow-sm'])(
    'flags %s', (line) => expect(violations(line)).toBe(true),
  );
  it.each(['text-xs', 'text-[12px]', 'font-size: 0.75rem', 'shadow-none', 'focus-visible:ring-2'])(
    'allows %s', (line) => expect(violations(line)).toBe(false),
  );

  it('uses readable type and avoids arbitrary elevation utilities in frontend source', () => {
    const failures: string[] = [];
    for (const file of readdirSync(source, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(?:tsx?|css)$/.test(file)) continue;
      readFileSync(join(source, file), 'utf8').split('\n').forEach((line, index) => {
        if (violations(line)) failures.push(`${file}:${index + 1}`);
      });
    }
    expect(failures).toEqual([]);
  });
});
