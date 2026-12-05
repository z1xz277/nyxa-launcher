export type BackgroundIntensity = 'off' | 'subtle' | 'normal';
export type UiDensity = 'comfortable' | 'compact';
export type InstallStage = 'checking' | 'downloading' | 'verifying' | 'launching';

export interface SavedGame {
  placeId: string;
  universeId: string;
  name: string;
  creator: string;
  iconUrl: string;
}

export interface NyxaSettings {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  hideAfterLaunch: boolean;
  autoUpdatePlayer: boolean;
  channel: string;
  backgroundIntensity: BackgroundIntensity;
  reduceMotion: boolean;
  uiDensity: UiDensity;
  games: SavedGame[];
  lastPlayedPlaceId: string | null;
  lastLaunchAt: string | null;
}

export interface PlayerStatus {
  installed: boolean;
  installedVersion: string | null;
  installedUpload: string | null;
  playerPath: string | null;
  latestVersion: string | null;
  latestUpload: string | null;
  updateAvailable: boolean;
  checkedAt: string | null;
  error: string | null;
}

export interface ResolvedGame {
  placeId: string;
  universeId: string;
  name: string;
  creator: string;
  iconUrl: string;
  playing: number;
  visits: number;
}

export interface InstallProgress {
  stage: InstallStage;
  percent: number;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface AppInfo {
  version: string;
  platform: string;
  logsPath: string;
}

export interface NyxaApi {
  getSettings: () => Promise<NyxaSettings>;
  saveSettings: (settings: NyxaSettings) => Promise<NyxaSettings>;
  resetSettings: () => Promise<NyxaSettings>;
  getPlayerStatus: () => Promise<PlayerStatus>;
  checkPlayer: () => Promise<PlayerStatus>;
  installPlayer: () => Promise<ActionResult>;
  playGame: (placeId: string) => Promise<ActionResult>;
  resolveGame: (input: string) => Promise<ResolvedGame>;
  getGameIcons: (placeIds: string[]) => Promise<Record<string, string>>;
  openLogsFolder: () => Promise<void>;
  getAppInfo: () => Promise<AppInfo>;
  minimizeWindow: () => void;
  toggleMaximizeWindow: () => void;
  closeWindow: () => void;
  onInstallProgress: (callback: (progress: InstallProgress) => void) => () => void;
}
