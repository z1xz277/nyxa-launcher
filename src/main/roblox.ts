export const CLIENT_SETTINGS_BASE = 'https://clientsettings.roblox.com';
export const DEFAULT_INSTALLER_HOST = 'setup.rbxcdn.com';
export const INSTALLER_FILE = 'RobloxPlayerInstaller.exe';
export const PLAYER_EXECUTABLE = 'RobloxPlayerBeta.exe';
export const MAX_INSTALLER_BYTES = 200 * 1024 * 1024;

export interface ClientVersionInfo {
  version: string;
  clientVersionUpload: string;
}

export function parseClientVersion(value: unknown): ClientVersionInfo | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const source = value as Record<string, unknown>;
  const version = typeof source.version === 'string' ? source.version : '';
  const upload = typeof source.clientVersionUpload === 'string' ? source.clientVersionUpload : '';
  if (!/^[\d.]+$/.test(version) || !/^version-[a-f0-9]{8,40}$/i.test(upload)) {
    return null;
  }
  return { version, clientVersionUpload: upload };
}

export function parsePlaceId(input: string): string | null {
  const value = input.trim();
  if (!value) {
    return null;
  }
  if (/^\d{1,20}$/.test(value)) {
    return value;
  }
  const fromPath = value.match(/\/games\/(\d{1,20})/i);
  if (fromPath) {
    return fromPath[1];
  }
  const fromQuery = value.match(/[?&]placeId=(\d{1,20})/i);
  if (fromQuery) {
    return fromQuery[1];
  }
  return null;
}

export function buildLaunchUrl(placeId: string): string {
  if (!/^\d{1,20}$/.test(placeId)) {
    throw new Error('A place ID must be numeric.');
  }
  return `roblox://experiences/start?placeId=${placeId}`;
}

export function buildVersionUrl(channel: string): string {
  const suffix = channel ? `/channel/${encodeURIComponent(channel)}` : '';
  return `${CLIENT_SETTINGS_BASE}/v2/client-version/WindowsPlayer${suffix}`;
}

export function isInstallerHost(host: string): boolean {
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+\.[a-z]{2,}$/.test(host);
}

export function buildInstallerUrl(host: string): string {
  if (!isInstallerHost(host)) {
    throw new Error('Unexpected installer host.');
  }
  return `https://${host}/${INSTALLER_FILE}`;
}

export function isVersionFolder(name: string): boolean {
  return /^version-[a-f0-9]{8,40}$/i.test(name);
}

export function compareVersionStrings(left: string, right: string): number {
  const a = left.split('.');
  const b = right.split('.');
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const x = Number.parseInt(a[index] ?? '0', 10) || 0;
    const y = Number.parseInt(b[index] ?? '0', 10) || 0;
    if (x !== y) {
      return x > y ? 1 : -1;
    }
  }
  return 0;
}

export function isRobloxAssetHost(host: string): boolean {
  return /(^|\.)(rbxcdn\.com|roblox\.com)$/i.test(host);
}
