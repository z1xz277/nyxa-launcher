import { contextBridge, ipcRenderer } from 'electron';
import type { LaunchStatus, NyxaApi, NyxaSettings } from '../shared/types.js' with {
  'resolution-mode': 'import',
};

const api: NyxaApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: NyxaSettings) => ipcRenderer.invoke('settings:save', settings),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  pickExecutable: () => ipcRenderer.invoke('executable:pick'),
  launchApp: () => ipcRenderer.invoke('app:launch'),
  openLogsFolder: () => ipcRenderer.invoke('logs:open'),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.send('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  onLaunchStatus: (callback: (status: LaunchStatus) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: LaunchStatus) => callback(status);
    ipcRenderer.on('launch-status', listener);
    return () => ipcRenderer.removeListener('launch-status', listener);
  },
};

contextBridge.exposeInMainWorld('nyxa', api);
