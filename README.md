![Nyxa](public/assets/nyxa-github-banner.png)

# Nyxa

A clean, minimal Windows launcher for a game or executable you choose.

## Download

Download **`Nyxa-Online-Setup.exe`** from the [latest GitHub release](https://github.com/z1xz277/nyxa-launcher/releases/latest). The small setup app downloads the full Nyxa installer from GitHub, verifies its SHA-256 checksum, and then starts the installation.

The release also includes `Nyxa-Setup-<version>.exe` for a full offline installation and `SHA256SUMS.txt` for verification.

## Windows SmartScreen

Nyxa is not code-signed. Windows may show **Windows protected your PC**. If you downloaded it directly from this repository, select **More info** and then **Run anyway**. Do not run copies obtained from untrusted sources.

## What Nyxa does

- Launches a user-selected executable.
- Passes user-saved command-line arguments.
- Uses a user-selected working directory.
- Saves launch and appearance preferences locally.
- Never modifies the selected executable or its files.

## What Nyxa never does

Nyxa does not perform DLL injection, memory editing, anti-cheat bypass, process tampering, priority changes, application closing, or file deletion.

## Development

```bash
npm ci
npm run dev
```

## Build the Windows installer

```bash
npm run package:win
npm run checksums
```

## Build the setup app

```bash
npm ci --prefix setup
npm --prefix setup run tauri dev
```

Create the distributable setup with:

```bash
npm --prefix setup run tauri build
```

## Verification

Every release includes `SHA256SUMS.txt`. The online setup refuses to start an installer unless its downloaded SHA-256 hash matches the published checksum.

## Credits

The mountain background is derived from an Unsplash photograph included in the application assets.
