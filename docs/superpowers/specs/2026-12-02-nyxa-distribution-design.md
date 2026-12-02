# Nyxa Distribution and Liquid Glass Design

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let new users download a small animated Nyxa online setup from GitHub, securely fetch and install the latest verified Windows build, while giving Nyxa a more modern monochrome liquid-glass home screen and refreshed brand assets.

**Architecture:** Nyxa remains an Electron app with an isolated preload bridge and legitimate launch-only behavior. A separate Tauri 2 setup app provides a small WebView2-based bootstrapper that queries GitHub Releases, downloads the full Electron/NSIS installer, verifies its SHA-256 checksum, and launches it. GitHub Actions builds and tests both apps, publishes versioned release assets and checksums, and maintains a stable online-setup asset name.

**Tech Stack:** Electron 45, Vite 8, React 19, TypeScript 7, Tailwind CSS 4, Framer Motion, electron-store, electron-builder, NSIS, Tauri 2, Rust, GitHub Actions, Vitest, Sharp.

**Spec:** This document is the implementation source of truth.

## Global Constraints

- Preserve the existing mountain-night photograph, starfield, haze, and parallax scene.
- Keep the palette strictly black, white, and gray; no neon, purple, RGB, or colored accents.
- Preserve the legitimate-launcher boundary: no DLL injection, memory editing, anti-cheat bypass, process tampering, priority changes, app closing, file deletion, or shell execution.
- Keep `contextIsolation: true`, `nodeIntegration: false`, and a narrow `contextBridge` API.
- Support Windows 10/11 x64 and a 900×600 minimum Nyxa window.
- Respect reduced-motion settings and keyboard accessibility.
- Publish only to the public repository `z1xz277/nyxa-launcher`.
- Do not add code signing because no certificate is available; document the expected SmartScreen warning.
- Keep setup downloads HTTPS-only and verify the full installer against `SHA256SUMS.txt` before execution.

## Release Asset Contract

Each `v*` tag produces a draft GitHub Release containing:

- `Nyxa-Online-Setup.exe` — stable asset name for the small Tauri bootstrapper.
- `Nyxa-Setup-<version>.exe` — full offline installer built with electron-builder/NSIS.
- `SHA256SUMS.txt` — SHA-256 hashes for both executables.
- Release notes generated from the tag and changelog.

The setup app calls `https://api.github.com/repos/z1xz277/nyxa-launcher/releases/latest` and selects the versioned `Nyxa-Setup-*.exe` asset for installation. It downloads `SHA256SUMS.txt`, verifies the selected installer, caches it under the Windows temp directory, and starts it with the NSIS-supported silent install flag only when the user chooses Install.

## Setup App Architecture

Create a separate Tauri 2 application under `setup/`:

- `setup/src/` contains the setup UI and TypeScript client.
- `setup/src-tauri/` contains the Rust command layer, release client, checksum verifier, and installer launcher.
- Tauri exposes only explicit commands: `fetch_release`, `download_installer`, `verify_installer`, and `launch_installer`.
- The frontend never receives a GitHub token, raw filesystem API, or arbitrary shell capability.
- The Rust layer owns network requests, file writes, hashing, and process spawning.
- The installer is launched with `shell: false` equivalent semantics and a fixed argument list.
- The setup window uses a custom transparent/mica-style frame, 480×680 minimum sizing, and the existing mountain background.
- Setup stages are Welcome, Checking, Downloading, Verifying, Ready, Installing, and Complete/Error.
- Progress is based on real byte counts; animation never fabricates completion.
- The UI includes Retry, Open Release Page, Cancel, and reduced-motion behavior.

### Setup Visual System

- Reuse the monochrome mountain photograph and Nyxa mark.
- Use a compact liquid-glass card with blurred backdrop, soft inner highlight, and a narrow specular rim.
- Animate the mark with a slow breathe/float and a draw-on highlight.
- Use a circular progress indicator with smooth interpolation and staged status copy.
- Keep all text readable at 100% and 200% scaling.
- Avoid continuous heavy blur or full-window distortion; animate transform and opacity primarily.

## Nyxa Home Redesign

Preserve the existing background and application architecture while restructuring the main screen into a glass command deck:

- Replace the flat hero treatment with a layered `GlassPanel` composition containing status, target identity, launch actions, and saved preferences.
- Add a compact glass navigation rail with the refreshed mark and subtle active-state liquid indicator.
- Add pointer-reactive specular highlights using CSS custom properties and `requestAnimationFrame`; no per-frame React state.
- Add spring-based entrance and tab transitions through Framer Motion.
- Keep the launch button as the brightest surface and the primary action.
- Keep Ready, Version, and Last launch visible in a glass status strip.
- Preserve all existing settings tabs and controls, restyled with the same glass tokens.
- Add a restrained animated glow or rim only on interactive glass; no infinite decorative motion on the dashboard.
- Maintain focus rings, semantic headings, ARIA state, and reduced-motion fallbacks.

### Brand Assets

- Revamp `public/assets/nyxa-mark.svg` into a crystalline N/mountain mark with monochrome glass highlights.
- Rasterize the mark to required PNG/ICO sizes with Sharp.
- Generate a 2560×1440 monochrome mountain banner asset without embedded text, then compose the final GitHub banner with an accurate SVG wordmark and tagline.
- Reuse the banner crop and mark in the setup app and repository social preview.

## Repository and CI

- Initialize a local Git repository on `main`.
- Add a README with screenshots, download instructions, security boundaries, build commands, and SmartScreen guidance.
- Add `.github/workflows/ci.yml` for typecheck, tests, production build, and setup tests/build.
- Add `.github/workflows/release.yml` triggered by `v*` tags to build both Windows executables, generate checksums, and upload a draft release.
- Keep GitHub tokens in Actions secrets only; none are shipped to clients.
- Ignore `node_modules`, build outputs, local logs, installer outputs, and temporary setup downloads.

## Security and Reliability

- Validate release JSON shape and asset names before use.
- Reject redirects to non-HTTPS URLs.
- Bound download size and show a clear error for unexpected content types.
- Verify SHA-256 before launching the installer.
- Never execute downloaded scripts or evaluate downloaded content.
- Preserve Nyxa's existing executable validation, tokenized arguments, working-directory validation, and `spawn` with shell execution disabled.
- Ensure setup failure never modifies Nyxa settings or launches an unverified binary.

## Testing and Verification

- Keep all existing Vitest suites green.
- Add Rust tests for release asset selection, checksum parsing, mismatch rejection, and HTTPS validation.
- Add setup UI tests for staged progress and error/retry states where practical.
- Run `npm run typecheck`, `npm test`, and `npm run build`.
- Build the Tauri setup in release mode and inspect the produced executable.
- Build the electron-builder NSIS installer and inspect the produced executable.
- Run the online setup against a draft release in a controlled Windows user session and confirm download, checksum verification, installer handoff, and error handling.
- Verify Nyxa at 1280×800 and 900×600, including settings, keyboard navigation, reduced motion, launch success, and launch error states.
- Run the Impeccable detector once after UI changes; Inter usage is an intentional exception because the original brief explicitly requests Inter or Geist.
- Publish the draft release only after all assets and checksums are verified.

## Rollout

1. Implement and verify the redesign, brand assets, installer, and setup app.
2. Commit the complete project and push `main` to `z1xz277/nyxa-launcher`.
3. Tag `v1.1.0` and let GitHub Actions create the draft release.
4. Download the produced assets, verify checksums, and smoke-test installation.
5. Publish the release and confirm the stable online setup downloads the correct full installer.
