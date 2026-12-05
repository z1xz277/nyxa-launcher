import { app, BrowserWindow, ipcMain, Menu, nativeImage, shell, Tray } from 'electron';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { appendFile, mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import Store from 'electron-store';
import {
  buildInstallerUrl,
  buildLaunchUrl,
  buildVersionUrl,
  compareVersionStrings,
  DEFAULT_INSTALLER_HOST,
  INSTALLER_FILE,
  isInstallerHost,
  isRobloxAssetHost,
  isVersionFolder,
  MAX_INSTALLER_BYTES,
  parseClientVersion,
  parsePlaceId,
  PLAYER_EXECUTABLE,
} from './roblox.js';
import { DEFAULT_SETTINGS, normalizeSettings } from '../shared/settings.js';
import type {
  ActionResult,
  AppInfo,
  InstallProgress,
  NyxaSettings,
  PlayerStatus,
  ResolvedGame,
} from '../shared/types.js';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const logsPath = path.join(app.getPath('userData'), 'logs');
const downloadPath = path.join(app.getPath('temp'), 'Nyxa');
const store = new Store<NyxaSettings>({ defaults: DEFAULT_SETTINGS });

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let installing = false;
let lastProgressAt = 0;
const iconCache = new Map<string, string>();

function log(message: string): void {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  void mkdir(logsPath, { recursive: true })
    .then(() => appendFile(path.join(logsPath, 'nyxa.log'), line, 'utf8'))
    .catch(() => undefined);
}

function trustedSender(event: Electron.IpcMainInvokeEvent): boolean {
  return event.sender === mainWindow?.webContents;
}

function sendProgress(progress: InstallProgress): void {
  const now = Date.now();
  if (progress.percent < 100 && now - lastProgressAt < 120) {
    return;
  }
  lastProgressAt = now;
  mainWindow?.webContents.send('install-progress', progress);
}

function applyPreferences(settings: NyxaSettings): void {
  app.setLoginItemSettings({ openAtLogin: settings.launchOnStartup });
}

function versionsDirectory(): string {
  const localAppData = process.env.LOCALAPPDATA ?? app.getPath('appData');
  return path.join(localAppData, 'Roblox', 'Versions');
}

async function readInstalledPlayer(): Promise<{
  upload: string | null;
  playerPath: string | null;
}> {
  let entries: string[];
  try {
    entries = await readdir(versionsDirectory());
  } catch {
    return { upload: null, playerPath: null };
  }

  const candidates: { upload: string; playerPath: string }[] = [];
  for (const entry of entries) {
    if (!isVersionFolder(entry)) {
      continue;
    }
    const playerPath = path.join(versionsDirectory(), entry, PLAYER_EXECUTABLE);
    try {
      await stat(playerPath);
      candidates.push({ upload: entry, playerPath });
    } catch {
      // folder without a player binary
    }
  }

  if (candidates.length === 0) {
    return { upload: null, playerPath: null };
  }
  candidates.sort((a, b) => compareVersionStrings(b.upload, a.upload));
  return { upload: candidates[0].upload, playerPath: candidates[0].playerPath };
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`Roblox returned ${response.status}.`);
  }
  return response.json();
}

async function fetchLatestVersion(channel: string): Promise<{ version: string; clientVersionUpload: string }> {
  const parsed = parseClientVersion(await fetchJson(buildVersionUrl(channel)));
  if (!parsed) {
    throw new Error('Roblox returned an unexpected version payload.');
  }
  return parsed;
}

async function readPlayerStatus(checkLatest: boolean): Promise<PlayerStatus> {
  const settings = normalizeSettings(store.store);
  const installed = await readInstalledPlayer();
  const status: PlayerStatus = {
    installed: Boolean(installed.playerPath),
    installedVersion: null,
    installedUpload: installed.upload,
    playerPath: installed.playerPath,
    latestVersion: null,
    latestUpload: null,
    updateAvailable: false,
    checkedAt: null,
    error: null,
  };

  if (!checkLatest) {
    return status;
  }

  try {
    const latest = await fetchLatestVersion(settings.channel);
    status.latestVersion = latest.version;
    status.latestUpload = latest.clientVersionUpload;
    status.checkedAt = new Date().toISOString();
    status.updateAvailable = Boolean(
      status.installed && status.latestUpload && status.installedUpload !== status.latestUpload,
    );
  } catch (error) {
    status.error = error instanceof Error ? error.message : 'Could not reach Roblox.';
    log(`Version check failed: ${status.error}`);
  }

  return status;
}

async function resolveInstallerHost(): Promise<string> {
  try {
    const payload = (await fetchJson('https://clientsettings.roblox.com/v1/installer-cdns')) as Record<
      string,
      unknown
    >;
    const hosts = Object.entries(payload)
      .filter(([, weight]) => typeof weight === 'number' && weight > 0)
      .map(([host]) => host)
      .filter(isInstallerHost);
    return hosts[0] ?? DEFAULT_INSTALLER_HOST;
  } catch {
    return DEFAULT_INSTALLER_HOST;
  }
}

async function verifyAuthenticode(filePath: string): Promise<{ ok: boolean; reason?: string }> {
  return new Promise((resolve) => {
    const script =
      '$s = Get-AuthenticodeSignature -LiteralPath $env:NYXA_FILE; @{ status = $s.Status.ToString(); subject = $s.SignerCertificate.Subject } | ConvertTo-Json -Compress';
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      {
        env: { ...process.env, NYXA_FILE: filePath },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );

    let output = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
    });
    child.once('error', () => resolve({ ok: false, reason: 'Could not verify the installer signature.' }));
    child.once('close', () => {
      try {
        const parsed = JSON.parse(output) as { status?: string; subject?: string };
        const signed = parsed.status === 'Valid';
        const fromRoblox = /Roblox/i.test(parsed.subject ?? '');
        if (signed && fromRoblox) {
          resolve({ ok: true });
          return;
        }
        resolve({
          ok: false,
          reason: signed
            ? 'The installer is signed, but not by Roblox Corporation.'
            : 'The installer signature could not be verified.',
        });
      } catch {
        resolve({ ok: false, reason: 'Could not read the installer signature.' });
      }
    });
  });
}

async function downloadInstaller(host: string): Promise<string> {
  const target = path.join(downloadPath, INSTALLER_FILE);
  await mkdir(downloadPath, { recursive: true });

  const response = await fetch(buildInstallerUrl(host), { signal: AbortSignal.timeout(120000) });
  if (!response.ok || !response.body) {
    throw new Error(`Roblox returned ${response.status} for the installer.`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!/^(application\/(x-msdownload|exe|octet-stream)|binary\/octet-stream)/i.test(contentType)) {
    throw new Error('Roblox served an unexpected file type.');
  }

  const declared = Number(response.headers.get('content-length') ?? '0');
  if (declared > MAX_INSTALLER_BYTES) {
    throw new Error('The installer is larger than expected.');
  }

  let received = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > MAX_INSTALLER_BYTES) {
        throw new Error('The installer is larger than expected.');
      }
      sendProgress({ stage: 'downloading', percent: Math.min(99, Math.round((received / declared) * 100)) });
      controller.enqueue(chunk);
    },
  });

  await pipeline(
    Readable.fromWeb(response.body.pipeThrough(counter) as never),
    createWriteStream(target),
  );
  sendProgress({ stage: 'downloading', percent: 100 });
  return target;
}

async function installPlayer(): Promise<ActionResult> {
  if (installing) {
    return { ok: false, error: 'An install is already running.' };
  }
  installing = true;
  try {
    sendProgress({ stage: 'checking', percent: 4 });
    const host = await resolveInstallerHost();
    const filePath = await downloadInstaller(host);

    sendProgress({ stage: 'verifying', percent: 100 });
    const signature = await verifyAuthenticode(filePath);
    if (!signature.ok) {
      await rm(filePath, { force: true });
      return { ok: false, error: signature.reason };
    }

    sendProgress({ stage: 'launching', percent: 100 });
    const child = spawn(filePath, [], { detached: true, stdio: 'ignore', windowsHide: false });
    child.once('error', (error) => log(`Installer failed to start: ${error.message}`));
    child.unref();
    log(`Started the official Roblox installer from ${host}.`);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The install failed.';
    log(`Install failed: ${message}`);
    return { ok: false, error: message };
  } finally {
    installing = false;
  }
}

async function playGame(placeId: string): Promise<ActionResult> {
  if (!/^\d{1,20}$/.test(placeId)) {
    return { ok: false, error: 'That place ID is not valid.' };
  }
  try {
    await shell.openExternal(buildLaunchUrl(placeId));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Roblox could not be started.';
    log(`Play failed: ${message}`);
    return { ok: false, error: message };
  }

  const settings = normalizeSettings(store.store);
  store.set({ lastPlayedPlaceId: placeId, lastLaunchAt: new Date().toISOString() });
  log(`Launched place ${placeId} through the official Roblox handler.`);

  if (settings.hideAfterLaunch) {
    mainWindow?.hide();
  }
  return { ok: true };
}

function readIconUrl(payload: unknown): string {
  const data = (payload as { data?: { imageUrl?: unknown }[] }).data;
  const url = data?.[0]?.imageUrl;
  return typeof url === 'string' ? url : '';
}

async function resolveGame(input: string): Promise<ResolvedGame> {
  const placeId = parsePlaceId(input);
  if (!placeId) {
    throw new Error('Enter a place ID or a roblox.com game link.');
  }

  const universe = (await fetchJson(`https://apis.roblox.com/universes/v1/places/${placeId}/universe`)) as {
    universeId?: unknown;
  };
  const universeId = typeof universe.universeId === 'number' ? String(universe.universeId) : '';
  if (!universeId) {
    throw new Error('Roblox does not know that place.');
  }

  const games = (await fetchJson(`https://games.roblox.com/v1/games?universeIds=${universeId}`)) as {
    data?: {
      name?: string;
      playing?: number;
      visits?: number;
      creator?: { name?: string };
    }[];
  };
  const game = games.data?.[0];
  if (!game?.name) {
    throw new Error('Roblox did not return details for that place.');
  }

  let iconUrl = '';
  try {
    iconUrl = readIconUrl(
      await fetchJson(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png&isCircular=false`,
      ),
    );
  } catch {
    iconUrl = '';
  }

  return {
    placeId,
    universeId,
    name: game.name,
    creator: game.creator?.name ?? '',
    iconUrl,
    playing: game.playing ?? 0,
    visits: game.visits ?? 0,
  };
}

async function readIconDataUrl(url: string): Promise<string> {
  if (!url.startsWith('https://')) {
    return '';
  }
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return '';
  }
  if (!isRobloxAssetHost(host)) {
    return '';
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) {
    return '';
  }
  const type = response.headers.get('content-type') ?? '';
  if (!/^image\/(png|jpeg|webp)/i.test(type)) {
    return '';
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > 2 * 1024 * 1024) {
    return '';
  }
  return `data:${type};base64,${buffer.toString('base64')}`;
}

async function readGameIcons(placeIds: string[]): Promise<Record<string, string>> {
  const settings = normalizeSettings(store.store);
  const icons: Record<string, string> = {};

  for (const placeId of placeIds.slice(0, 24)) {
    if (!/^\d{1,20}$/.test(placeId)) {
      continue;
    }
    const cached = iconCache.get(placeId);
    if (cached) {
      icons[placeId] = cached;
      continue;
    }
    const game = settings.games.find((entry) => entry.placeId === placeId);
    if (!game?.iconUrl) {
      continue;
    }
    try {
      const dataUrl = await readIconDataUrl(game.iconUrl);
      if (dataUrl) {
        iconCache.set(placeId, dataUrl);
        icons[placeId] = dataUrl;
      }
    } catch {
      // leave the card without art
    }
  }

  return icons;
}

function createTray(): void {
  if (tray) {
    return;
  }
  const iconPath = path.join(app.getAppPath(), 'public', 'assets', 'nyxa-mark-tray.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('Nyxa');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open Nyxa', click: () => showMainWindow() },
      { type: 'separator' },
      {
        label: 'Quit Nyxa',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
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
    return settings;
  });

  ipcMain.handle('settings:reset', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    store.store = { ...DEFAULT_SETTINGS };
    applyPreferences(DEFAULT_SETTINGS);
    iconCache.clear();
    return { ...DEFAULT_SETTINGS };
  });

  ipcMain.handle('player:status', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return readPlayerStatus(false);
  });

  ipcMain.handle('player:check', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return readPlayerStatus(true);
  });

  ipcMain.handle('player:install', (event) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return installPlayer();
  });

  ipcMain.handle('player:play', (event, placeId: unknown) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    return playGame(typeof placeId === 'string' ? placeId : '');
  });

  ipcMain.handle('games:resolve', async (event, input: unknown) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    const value = typeof input === 'string' ? input.slice(0, 400) : '';
    const game = await resolveGame(value);
    log(`Resolved place ${game.placeId} to ${game.name}.`);
    return game;
  });

  ipcMain.handle('games:icons', (event, placeIds: unknown) => {
    if (!trustedSender(event)) {
      throw new Error('Untrusted IPC sender.');
    }
    const ids = Array.isArray(placeIds) ? placeIds.filter((id): id is string => typeof id === 'string') : [];
    return readGameIcons(ids);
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
    return { version: app.getVersion(), platform: process.platform, logsPath };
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
    width: 1180,
    height: 760,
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

  mainWindow.once('ready-to-show', () => mainWindow?.show());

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
