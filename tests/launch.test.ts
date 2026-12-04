import { describe, expect, it } from 'vitest';
import { getTargetName, parseLaunchArguments } from '../src/shared/launch';

describe('parseLaunchArguments', () => {
  it('splits ordinary arguments on whitespace', () => {
    expect(parseLaunchArguments('--windowed --profile default')).toEqual([
      '--windowed',
      '--profile',
      'default',
    ]);
  });

  it('keeps quoted values together', () => {
    expect(parseLaunchArguments('--profile "Cool Place" --name \'Nyxa User\'')).toEqual([
      '--profile',
      'Cool Place',
      '--name',
      'Nyxa User',
    ]);
  });

  it('preserves Windows path backslashes', () => {
    expect(parseLaunchArguments('--path "C:\\Games\\Nyxa"')).toEqual([
      '--path',
      'C:\\Games\\Nyxa',
    ]);
  });

  it('supports escaped quotes and empty quoted arguments', () => {
    expect(parseLaunchArguments('--label "Say \\"hello\\"" ""')).toEqual([
      '--label',
      'Say "hello"',
      '',
    ]);
  });

  it('rejects an unterminated quote', () => {
    expect(() => parseLaunchArguments('--profile "Cool Place')).toThrow(
      'Close the quoted value before launching.',
    );
  });
});

describe('getTargetName', () => {
  it('uses a friendly fallback before an executable is selected', () => {
    expect(getTargetName('')).toBe('Your game');
  });

  it('derives a readable name from a Windows executable path', () => {
    expect(getTargetName('C:\\Games\\Nyxa_Quest\\nyxa-quest.exe')).toBe('nyxa quest');
  });
});
