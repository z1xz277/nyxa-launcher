import type {
  BackgroundIntensity,
  FpsPreset,
  NyxaSettings,
  ProcessPriority,
  UiDensity,
} from './types.js';

export const DEFAULT_SETTINGS: NyxaSettings = {
  launchOnStartup: false,
  minimizeToTray: true,
  closeAfterLaunch: false,
  language: 'en-US',
  fpsPreset: 'default',
  processPriority: 'normal',
  closeBackgroundApps: false,
  cleanTempFiles: false,
  executablePath: '',
  launchArguments: '',
  workingDirectory: '',
  verifyPathBeforeLaunch: true,
  backgroundIntensity: 'normal',
  reduceMotion: false,
  uiDensity: 'comfortable',
  lastLaunchAt: null,
};

const fpsPresets: FpsPreset[] = ['default', 'balanced', 'performance', 'max'];
const processPriorities: ProcessPriority[] = ['normal', 'above-normal', 'high'];
const backgroundIntensities: BackgroundIntensity[] = ['off', 'subtle', 'normal'];
const uiDensities: UiDensity[] = ['comfortable', 'compact'];

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function enumOr<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === 'string' && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

export function normalizeSettings(value: unknown): NyxaSettings {
  const input = record(value);

  return {
    launchOnStartup: booleanOr(input.launchOnStartup, DEFAULT_SETTINGS.launchOnStartup),
    minimizeToTray: booleanOr(input.minimizeToTray, DEFAULT_SETTINGS.minimizeToTray),
    closeAfterLaunch: booleanOr(input.closeAfterLaunch, DEFAULT_SETTINGS.closeAfterLaunch),
    language: 'en-US',
    fpsPreset: enumOr(input.fpsPreset, fpsPresets, DEFAULT_SETTINGS.fpsPreset),
    processPriority: enumOr(
      input.processPriority,
      processPriorities,
      DEFAULT_SETTINGS.processPriority,
    ),
    closeBackgroundApps: booleanOr(
      input.closeBackgroundApps,
      DEFAULT_SETTINGS.closeBackgroundApps,
    ),
    cleanTempFiles: booleanOr(input.cleanTempFiles, DEFAULT_SETTINGS.cleanTempFiles),
    executablePath: stringOr(input.executablePath, DEFAULT_SETTINGS.executablePath),
    launchArguments: stringOr(input.launchArguments, DEFAULT_SETTINGS.launchArguments),
    workingDirectory: stringOr(input.workingDirectory, DEFAULT_SETTINGS.workingDirectory),
    verifyPathBeforeLaunch: booleanOr(
      input.verifyPathBeforeLaunch,
      DEFAULT_SETTINGS.verifyPathBeforeLaunch,
    ),
    backgroundIntensity: enumOr(
      input.backgroundIntensity,
      backgroundIntensities,
      DEFAULT_SETTINGS.backgroundIntensity,
    ),
    reduceMotion: booleanOr(input.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
    uiDensity: enumOr(input.uiDensity, uiDensities, DEFAULT_SETTINGS.uiDensity),
    lastLaunchAt:
      typeof input.lastLaunchAt === 'string' ? input.lastLaunchAt : DEFAULT_SETTINGS.lastLaunchAt,
  };
}
