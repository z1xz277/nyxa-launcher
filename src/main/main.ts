import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell, Tray } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Store from 'electron-store';
import {
  defaultWorkingDirectory,
  validateExecutablePath,
  validateWorkingDirectory,
} from './launcher.js';
import { parseLaunchArguments } from '../shared/launch.js';
import { DEFAULT_SETTINGS, normalizeSettings } from '../shared/settings.js';
import type {
  AppInfo,
  LaunchResult,
  LaunchStatus,
  NyxaSettings,
  PickExecutableResult,
} from '../shared/types.js';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const logsPath = path.join(app.getPath('userData'), 'logs');
const store = new Store<NyxaSettings>({ defaults: DEFAULT_SETTINGS });

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let launchedProcess: ChildProcess | null = null;
let isQuitting = false;

let launchStatus: LaunchStatus = {
  state: 'idle',
  message: 'Ready when you are.',
  updatedAt: new Date().toISOString(),
};

function log(message: string): void {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  void mkdir(logsPath, { recursive: true })
    .then(() => appendFile(path.join(logsPath, 'nyxa.log'), line, 'utf8'))
    .catch(() => undefined);
}

function sendStatus(status: LaunchStatus): void {
  launchStatus = status;
  mainWindow?.webContents.send('launch-status', status);
}

function trustedSender(event: Electron.IpcMainInvokeEvent): boolean {
  return event.sender === mainWindow?.webContents;
}

function applyPreferences(settings: NyxaSettings): void {
  app.setLoginItemSettings({ openAtLogin: settings.launchOnStartup });
}

function createTray(): void {
  if (tray || !Menu) {
    return;
  }

  const iconPath = path.join(app.getAppPath(), 'public', 'assets', 'nyxa-mark-tray.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('Nyxa');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Nyxa',
      click: () => showMainWindow(),
    },
    { type: 'separator' },
    {
      label: 'Quit Nyxa',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => showMainWindow());
}

function showMainWindow(): void {
  if (!mainWindow) {
    void createWindow();
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

function friendlyLaunchError(error: NodeJS.ErrnoException): string {
  if (error.code === 'ENOENT') {
    return 'Nyxa could not find that executable. Check the path in Settings → Launch.';
  }
  if (error.code === 'EACCES') {
    return 'Windows blocked that executable. Check the file permissions or choose another app.';
  }
  if (error.code === 'ENOEXEC') {
    return 'That file is not a valid Windows executable. Choose an .exe or .com file.';
  }
  return `Nyxa could not start the app. ${error.message}`;
}

async function launchApp(): Promise<LaunchResult> {
  if (launchedProcess) {
    const message = 'That app is already running.';
    sendStatus({ state: 'running', message, updatedAt: new Date().toISOString() });
    return { ok: false, error: message };
  }

  const settings = normalizeSettings(store.store);
  const executableError = await validateExecutablePath(
    settings.executablePath,
    settings.verifyPathBeforeLaunch,
  );
  if (executableError) {
    sendStatus({ state: 'error', message: executableError, updatedAt: new Date().toISOString() });
    log(`Launch rejected: ${executableError}`);
    return { ok: false, error: executableError };
  }

  const workingDirectoryError = await validateWorkingDirectory(
    settings.executablePath,
    settings.workingDirectory,
  );
  if (workingDirectoryError) {
    sendStatus({
      state: 'error',
      message: workingDirectoryError,
      updatedAt: new Date().toISOString(),
    });
    log(`Launch rejected: ${workingDirectoryError}`);
    return { ok: false, error: workingDirectoryError };
  }

  let args: string[];
  try {
    args = parseLaunchArguments(settings.launchArguments);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Check the launch arguments.';
    sendStatus({ state: 'error', message, updatedAt: new Date().toISOString() });
    return { ok: false, error: message };
  }

  sendStatus({
    state: 'launching',
    message: 'Starting your app…',
    updatedAt: new Date().toISOString(),
  });

  return new Promise<LaunchResult>((resolve) => {
    let child: ChildProcess;
    try {
      child = spawn(settings.executablePath, args, {
        cwd: settings.workingDirectory || defaultWorkingDirectory(settings.executablePath),
        shell: false,
        windowsHide: true,
        stdio: 'ignore',
      });
    } catch (error) {
      const message = friendlyLaunchError(error as NodeJS.ErrnoException);
      sendStatus({ state: 'error', message, updatedAt: new Date().toISOString() });
      log(`Launch failed: ${message}`);
      resolve({ ok: false, error: message });
      return;
    }

    launchedProcess = child;
    log(
      `Launching ${settings.executablePath} with ${args.length} argument(s). Performance preset: ${settings.fpsPreset}; priority preference: ${settings.processPriority}.`,
    );

    child.once('spawn', () => {
      const launchedAt = new Date().toISOString();
      store.set('lastLaunchAt', launchedAt);
      sendStatus({
        state: 'running',
        message: 'Your app is running.',
        updatedAt: launchedAt,
      });
      log(`Process started with PID ${child.pid ?? 'unknown'}.`);

      if (settings.closeAfterLaunch) {
        setTimeout(() => mainWindow?.close(), 180);
      }
      resolve({ ok: true, pid: child.pid });
    });

    child.once('error', (error) => {
      if (launchedProcess === child) {
        launchedProcess = null;
      }
      const nodeError = error as NodeJS.ErrnoException;
      const message = friendlyLaunchError(nodeError);
      sendStatus({ state: 'error', message, updatedAt: new Date().toISOString() });
      log(`Launch failed: ${message}`);
      resolve({ ok: false, error: message });
    });

    child.once('exit', (code, signal) => {
      if (launchedProcess === child) {
        launchedProcess = null;
      }
      log(`Process exited with code ${code ?? 'unknown'} and signal ${signal ?? 'none'}.`);
      if (!isQuitting) {
        sendStatus({
          state: 'idle',
          message: 'Your app closed. Ready for another launch.',
          updatedAt: new Date().toISOString(),
        });
      }
    });
  });
}

function registerIpc(): void {
  ipcMain.handle('settings:get', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return normalizeSettings(store.store);
  });

  ipcMain.handle('settings:save', (event, value: unknown) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    const settings = normalizeSettings(value);
    store.store = settings;
    applyPreferences(settings);
    log('Settings saved.');
    return settings;
  });

  ipcMain.handle('settings:reset', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    store.store = { ...DEFAULT_SETTINGS };
    applyPreferences(DEFAULT_SETTINGS);
    sendStatus({
      state: 'idle',
      message: 'Ready when you are.',
      updatedAt: new Date().toISOString(),
    });
    log('Settings reset to defaults.');
    return { ...DEFAULT_SETTINGS };
  });

  ipcMain.handle('executable:pick', async (event): Promise<PickExecutableResult> => {
    if (!trustedSender(event) || !mainWindow) {
      return { canceled: true };
    }
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose your game or app',
      properties: ['openFile'],
      filters:
        process.platform === 'win32'
          ? [{ name: 'Applications', extensions: ['exe', 'com'] }]
          : [{ name: 'All files', extensions: ['*'] }],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    return { canceled: false, path: result.filePaths[0] };
  });

  ipcMain.handle('app:launch', (event) => {
    if (!trustedSender(event)) {
      return { ok: false, error: 'Untrusted IPC sender.' } satisfies LaunchResult;
    }
    return launchApp();
  });

  ipcMain.handle('logs:open', async (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    await mkdir(logsPath, { recursive: true });
    await shell.openPath(logsPath);
  });

  ipcMain.handle('app:info', (event): AppInfo => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return {
      version: app.getVersion(),
      platform: process.platform,
      logsPath,
    };
  });

  ipcMain.on('window:minimize', (event) => {
    if (trustedSender(event)) {
      mainWindow?.minimize();
    }
  });

  ipcMain.on('window:toggle-maximize', (event) => {
    if (!trustedSender(event) || !mainWindow) {
      return;
    }
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.on('window:close', (event) => {
    if (trustedSender(event)) {
      mainWindow?.close();
    }
  });
}

async function createWindow(): Promise<void> {
  if (mainWindow) {
    showMainWindow();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    show: false,
    backgroundColor: '#0A0A0B',
    autoHideMenuBar: true,
    icon: path.join(app.getAppPath(), 'public', 'assets', 'nyxa-mark.png'),
    title: 'Nyxa',
    webPreferences: {
      preload: path.join(moduleDirectory, '..', 'preload', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.webContents.send('launch-status', launchStatus);
  });

  mainWindow.on('close', (event) => {
    const settings = normalizeSettings(store.store);
    if (!isQuitting && settings.minimizeToTray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (!isQuitting && !tray) {
      app.quit();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());

  if (process.env.NYXA_DEV === '1') {
    await mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    await mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showMainWindow());
  app.whenReady().then(async () => {
    app.setAppUserModelId('com.nyxa.launcher');
    registerIpc();
    applyPreferences(normalizeSettings(store.store));
    createTray();
    await createWindow();
    log('Nyxa started.');
  });
}

app.on('before-quit', () => {
  isQuitting = true;
  launchedProcess?.unref();
});

app.on('window-all-closed', () => {
  if (!tray) {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void createWindow();
  }
});
