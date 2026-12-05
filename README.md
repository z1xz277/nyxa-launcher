# Nyxa

![Nyxa banner](public/assets/nyxa-github-banner.png)

Nyxa is a minimal Windows bootstrapper for Roblox. It keeps the official Roblox Player up to date, keeps your favourite experiences in one glass library, and starts them through Roblox's own handler.

## Download

Grab `Nyxa-Online-Setup.exe` from the [latest release](https://github.com/z1xz277/nyxa-launcher/releases/latest). It downloads the newest verified Nyxa build and installs it. `Nyxa-Setup-<version>.exe` is the full offline installer, and `SHA256SUMS.txt` lists the hashes for both.

Windows shows a SmartScreen warning on first run because the builds are not code signed. Choose **More info → Run anyway** if the hash matches `SHA256SUMS.txt`.

## What Nyxa does

- **Detects the player.** Nyxa reads `%LOCALAPPDATA%\Roblox\Versions` and compares the installed build with the newest one Roblox publishes.
- **Installs and updates.** It downloads `RobloxPlayerInstaller.exe` from Roblox's own CDN, refuses it unless the Authenticode signature is valid and issued to Roblox Corporation, then runs it.
- **Keeps a library.** Paste a place ID or a `roblox.com/games/...` link. Nyxa reads the name, creator and icon from Roblox's public APIs and stores it locally.
- **Launches games.** Play opens `roblox://experiences/start?placeId=...`, the same handler the Play button on roblox.com uses.

## What Nyxa never does

Nyxa never injects DLLs, edits memory, modifies game files, changes process priorities, closes other apps or bypasses anti-cheat. It launches Roblox; it does not touch the game client.

## Development

```bash
npm install
npm run dev        # Vite + Electron with hot reload
npm run typecheck
npm test
npm run build
```

## Build the Windows installer

```bash
npm run package:win      # release/Nyxa-Setup-<version>.exe
npm run checksums        # release/SHA256SUMS.txt
```

The online setup app lives in `setup/` (Tauri 2) and is built with `npm --prefix setup run tauri build`.

## Credits

Background photo: Yosemite at night. Icons: [lucide](https://lucide.dev). Fonts: Inter.
