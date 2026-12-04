import { describe, expect, it } from 'vitest';
import { installerArgs } from '../setup/src/lib/installer';

describe('installerArgs', () => {
  it('uses only the NSIS silent flag', () => {
    expect(installerArgs()).toEqual(['/S']);
  });

  it('returns a fresh array for each call', () => {
    const first = installerArgs();
    first.push('/D=C:/tmp');
    expect(installerArgs()).toEqual(['/S']);
  });
});
