import { describe, expect, it } from 'vitest';
import { formatChecksums } from '../scripts/lib/checksums.mjs';

describe('formatChecksums', () => {
  it('formats deterministic SHA-256 lines sorted by file name', () => {
    const entries = [
      { file: 'Nyxa-Setup-1.1.0.exe', hash: 'b'.repeat(64) },
      { file: 'Nyxa-Online-Setup.exe', hash: 'a'.repeat(64) },
    ];
    expect(formatChecksums(entries)).toBe(
      `${'a'.repeat(64)}  Nyxa-Online-Setup.exe\n${'b'.repeat(64)}  Nyxa-Setup-1.1.0.exe\n`,
    );
  });

  it('rejects malformed hashes', () => {
    expect(() => formatChecksums([{ file: 'bad.exe', hash: 'abc' }])).toThrow(
      'SHA-256 hash must contain 64 hexadecimal characters.',
    );
  });
});
