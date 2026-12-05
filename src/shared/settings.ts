import type { BackgroundIntensity, NyxaSettings, SavedGame, UiDensity } from './types.js';

export const MAX_SAVED_GAMES = 24;

export const DEFAULT_SETTINGS: NyxaSettings = {
  launchOnStartup: false,
  minimizeToTray: true,
  hideAfterLaunch: false,
  autoUpdatePlayer: true,
  channel: '',
  backgroundIntensity: 'normal',
  reduceMotion: false,
  uiDensity: 'comfortable',
  games: [],
  lastPlayedPlaceId: null,
  lastLaunchAt: null,
};

const INTENSITIES: BackgroundIntensity[] = ['off', 'subtle', 'normal'];
const DENSITIES: UiDensity[] = ['comfortable', 'compact'];

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function readNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function normalizeChannel(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  const channel = value.trim();
  return /^[A-Za-z0-9]{1,32}$/.test(channel) ? channel : '';
}

function normalizeGame(value: unknown): SavedGame | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const game = value as Record<string, unknown>;
  const placeId = readString(game.placeId, '');
  if (!/^\d{1,20}$/.test(placeId)) {
    return null;
  }
  const iconUrl = readString(game.iconUrl, '');
  return {
    placeId,
    universeId: readString(game.universeId, ''),
    name: readString(game.name, 'Untitled experience').slice(0, 120),
    creator: readString(game.creator, '').slice(0, 80),
    iconUrl: iconUrl.startsWith('https://') ? iconUrl : '',
  };
}

export function normalizeGames(value: unknown): SavedGame[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const games: SavedGame[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const game = normalizeGame(entry);
    if (!game || seen.has(game.placeId)) {
      continue;
    }
    seen.add(game.placeId);
    games.push(game);
    if (games.length === MAX_SAVED_GAMES) {
      break;
    }
  }
  return games;
}

export function normalizeSettings(value: unknown): NyxaSettings {
  const source = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const games = normalizeGames(source.games);
  const lastPlayedPlaceId = readNullableString(source.lastPlayedPlaceId);

  return {
    launchOnStartup: readBoolean(source.launchOnStartup, DEFAULT_SETTINGS.launchOnStartup),
    minimizeToTray: readBoolean(source.minimizeToTray, DEFAULT_SETTINGS.minimizeToTray),
    hideAfterLaunch: readBoolean(source.hideAfterLaunch, DEFAULT_SETTINGS.hideAfterLaunch),
    autoUpdatePlayer: readBoolean(source.autoUpdatePlayer, DEFAULT_SETTINGS.autoUpdatePlayer),
    channel: normalizeChannel(source.channel),
    backgroundIntensity: INTENSITIES.includes(source.backgroundIntensity as BackgroundIntensity)
      ? (source.backgroundIntensity as BackgroundIntensity)
      : DEFAULT_SETTINGS.backgroundIntensity,
    reduceMotion: readBoolean(source.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
    uiDensity: DENSITIES.includes(source.uiDensity as UiDensity)
      ? (source.uiDensity as UiDensity)
      : DEFAULT_SETTINGS.uiDensity,
    games,
    lastPlayedPlaceId:
      lastPlayedPlaceId && games.some((game) => game.placeId === lastPlayedPlaceId)
        ? lastPlayedPlaceId
        : null,
    lastLaunchAt: readNullableString(source.lastLaunchAt),
  };
}
