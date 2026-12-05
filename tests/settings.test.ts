import { describe, expect, test } from 'vitest';
import { DEFAULT_SETTINGS, MAX_SAVED_GAMES, normalizeChannel, normalizeSettings } from '../src/shared/settings';

const game = {
  placeId: '1818',
  universeId: '99',
  name: 'Doors',
  creator: 'LSPLASH',
  iconUrl: 'https://tr.rbxcdn.com/icon.png',
};

describe('normalizeSettings', () => {
  test('falls back to defaults for an unknown payload', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('nope')).toEqual(DEFAULT_SETTINGS);
  });

  test('keeps valid values and drops unsafe ones', () => {
    const settings = normalizeSettings({
      launchOnStartup: true,
      channel: 'ZNext',
      backgroundIntensity: 'off',
      uiDensity: 'compact',
      games: [game, { placeId: 'abc' }, { ...game, placeId: '1818' }],
      lastPlayedPlaceId: '1818',
    });

    expect(settings.launchOnStartup).toBe(true);
    expect(settings.channel).toBe('ZNext');
    expect(settings.backgroundIntensity).toBe('off');
    expect(settings.uiDensity).toBe('compact');
    expect(settings.games).toEqual([game]);
    expect(settings.lastPlayedPlaceId).toBe('1818');
  });

  test('rejects a last played place that is not saved', () => {
    expect(normalizeSettings({ games: [game], lastPlayedPlaceId: '42' }).lastPlayedPlaceId).toBeNull();
  });

  test('drops icons that are not https', () => {
    const settings = normalizeSettings({ games: [{ ...game, iconUrl: 'http://tr.rbxcdn.com/icon.png' }] });
    expect(settings.games[0].iconUrl).toBe('');
  });

  test('caps the saved library', () => {
    const games = Array.from({ length: MAX_SAVED_GAMES + 5 }, (_, index) => ({
      ...game,
      placeId: String(1000 + index),
    }));
    expect(normalizeSettings({ games }).games).toHaveLength(MAX_SAVED_GAMES);
  });
});

describe('normalizeChannel', () => {
  test('accepts simple channel names only', () => {
    expect(normalizeChannel('')).toBe('');
    expect(normalizeChannel(' ZNext ')).toBe('ZNext');
    expect(normalizeChannel('bad/channel')).toBe('');
    expect(normalizeChannel(42)).toBe('');
  });
});
