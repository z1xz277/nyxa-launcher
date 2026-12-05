import { contextBridge, ipcRenderer } from 'electron';
import type { InstallProgress, NyxaApi, NyxaSettings } from '../shared/types.js' with {
  'resolution-mode': 'import',
};

const api: NyxaApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: NyxaSettings) => ipcRenderer.invoke('settings:save', settings),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  getPlayerStatus: () => ipcRenderer.invoke('player:status'),
  checkPlayer: () => ipcRenderer.invoke('player:check'),
  installPlayer: () => ipcRenderer.invoke('player:install'),
  playGame: (placeId: string) => ipcRenderer.invoke('player:play', placeId),
  resolveGame: (input: string) => ipcRenderer.invoke('games:resolve', input),
  getGameIcons: (placeIds: string[]) => ipcRenderer.invoke('games:icons', placeIds),
  openLogsFolder: () => ipcRenderer.invoke('logs:open'),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.send('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  onInstallProgress: (callback: (progress: InstallProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: InstallProgress) =>
      callback(progress);
    ipcRenderer.on('install-progress', listener);
    return () => ipcRenderer.removeListener('install-progress', listener);
  },
};

contextBridge.exposeInMainWorld('nyxa', api);
