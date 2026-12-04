import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/shared/settings';

describe('normalizeSettings', () => {
  it('returns defaults when no settings are supplied', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('preserves valid persisted preferences', () => {
    const input = {
      ...DEFAULT_SETTINGS,
      minimizeToTray: true,
      fpsPreset: 'performance',
      executablePath: 'C:\\Games\\Nyx.exe',
      launchArguments: '--windowed --profile "Cool Place"',
      backgroundIntensity: 'subtle',
      uiDensity: 'compact',
    };

    expect(normalizeSettings(input)).toEqual(input);
  });

  it('replaces invalid values with safe defaults', () => {
    const result = normalizeSettings({
      launchOnStartup: 'yes',
      fpsPreset: 'ultra',
      backgroundIntensity: 'wild',
      uiDensity: 'tiny',
      executablePath: 42,
    });

    expect(result.launchOnStartup).toBe(DEFAULT_SETTINGS.launchOnStartup);
    expect(result.fpsPreset).toBe(DEFAULT_SETTINGS.fpsPreset);
    expect(result.backgroundIntensity).toBe(DEFAULT_SETTINGS.backgroundIntensity);
    expect(result.uiDensity).toBe(DEFAULT_SETTINGS.uiDensity);
    expect(result.executablePath).toBe('');
  });
});
