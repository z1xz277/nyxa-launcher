export type FpsPreset = 'default' | 'balanced' | 'performance' | 'max';
export type ProcessPriority = 'normal' | 'above-normal' | 'high';
export type BackgroundIntensity = 'off' | 'subtle' | 'normal';
export type UiDensity = 'comfortable' | 'compact';
export type LaunchState = 'idle' | 'launching' | 'running' | 'error';

export interface NyxaSettings {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  closeAfterLaunch: boolean;
  language: 'en-US';
  fpsPreset: FpsPreset;
  processPriority: ProcessPriority;
  closeBackgroundApps: boolean;
  cleanTempFiles: boolean;
  executablePath: string;
  launchArguments: string;
  workingDirectory: string;
  verifyPathBeforeLaunch: boolean;
  backgroundIntensity: BackgroundIntensity;
  reduceMotion: boolean;
  uiDensity: UiDensity;
  lastLaunchAt: string | null;
}

export interface LaunchStatus {
  state: LaunchState;
  message: string;
  updatedAt: string;
}

export interface LaunchResult {
  ok: boolean;
  pid?: number;
  error?: string;
}

export interface PickExecutableResult {
  canceled: boolean;
  path?: string;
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
  pickExecutable: () => Promise<PickExecutableResult>;
  launchApp: () => Promise<LaunchResult>;
  openLogsFolder: () => Promise<void>;
  getAppInfo: () => Promise<AppInfo>;
  minimizeWindow: () => void;
  toggleMaximizeWindow: () => void;
  closeWindow: () => void;
  onLaunchStatus: (callback: (status: LaunchStatus) => void) => () => void;
}
