import { describe, expect, test } from 'vitest';
import {
  buildInstallerUrl,
  buildLaunchUrl,
  buildVersionUrl,
  compareVersionStrings,
  isInstallerHost,
  isRobloxAssetHost,
  isVersionFolder,
  parseClientVersion,
  parsePlaceId,
} from '../src/main/roblox';

describe('parseClientVersion', () => {
  test('accepts the official clientsettings payload', () => {
    expect(
      parseClientVersion({ version: '0.749.0.7491426', clientVersionUpload: 'version-a6be0dc9d0dd480e' }),
    ).toEqual({ version: '0.749.0.7491426', clientVersionUpload: 'version-a6be0dc9d0dd480e' });
  });

  test('rejects payloads with an unexpected shape', () => {
    expect(parseClientVersion({ version: 'latest', clientVersionUpload: 'version-a6be0dc9' })).toBeNull();
    expect(parseClientVersion(null)).toBeNull();
  });
});

describe('parsePlaceId', () => {
  test('reads a bare id, a game url and a launch url', () => {
    expect(parsePlaceId(' 1818 ')).toBe('1818');
    expect(parsePlaceId('https://www.roblox.com/games/4924922222/Doors')).toBe('4924922222');
    expect(parsePlaceId('roblox://experiences/start?placeId=606849621')).toBe('606849621');
  });

  test('returns null for input without a place id', () => {
    expect(parsePlaceId('roblox.com/home')).toBeNull();
    expect(parsePlaceId('')).toBeNull();
  });
});

describe('urls', () => {
  test('builds the official launch and version urls', () => {
    expect(buildLaunchUrl('1818')).toBe('roblox://experiences/start?placeId=1818');
    expect(buildVersionUrl('')).toBe('https://clientsettings.roblox.com/v2/client-version/WindowsPlayer');
    expect(buildVersionUrl('ZNext')).toBe(
      'https://clientsettings.roblox.com/v2/client-version/WindowsPlayer/channel/ZNext',
    );
    expect(() => buildLaunchUrl('abc')).toThrow();
  });

  test('only builds installer urls for real hosts', () => {
    expect(buildInstallerUrl('setup.rbxcdn.com')).toBe('https://setup.rbxcdn.com/RobloxPlayerInstaller.exe');
    expect(isInstallerHost('setup.rbxcdn.com')).toBe(true);
    expect(isInstallerHost('localhost')).toBe(false);
    expect(isInstallerHost('evil.com/setup.rbxcdn.com')).toBe(false);
    expect(() => buildInstallerUrl('../evil')).toThrow();
  });

  test('accepts only roblox asset hosts for icons', () => {
    expect(isRobloxAssetHost('tr.rbxcdn.com')).toBe(true);
    expect(isRobloxAssetHost('thumbnails.roblox.com')).toBe(true);
    expect(isRobloxAssetHost('rbxcdn.com.evil.net')).toBe(false);
  });
});

describe('versions', () => {
  test('recognises version folders', () => {
    expect(isVersionFolder('version-a6be0dc9d0dd480e')).toBe(true);
    expect(isVersionFolder('RobloxPlayerBeta.exe')).toBe(false);
  });

  test('compares dotted version strings numerically', () => {
    expect(compareVersionStrings('0.749.0.7491426', '0.749.0.7491426')).toBe(0);
    expect(compareVersionStrings('0.750.0.7500001', '0.749.0.7491426')).toBe(1);
    expect(compareVersionStrings('0.748.0.1', '0.749')).toBe(-1);
  });
});
