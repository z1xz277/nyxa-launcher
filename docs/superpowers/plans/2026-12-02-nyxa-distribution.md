# Nyxa Distribution and Liquid Glass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Nyxa 1.1.0 as a public GitHub-downloadable Windows product with a small animated online setup, a full offline installer, refreshed monochrome branding, and a liquid-glass home screen that preserves the mountain background.

**Architecture:** Keep Nyxa as the existing secure Electron app and add electron-builder/NSIS for the full Windows installer. Add a separate Tauri 2 setup app that queries GitHub Releases, downloads the versioned installer, verifies SHA-256, and launches it through explicit Rust commands. GitHub Actions tests and builds both apps, then publishes a draft release with stable and versioned asset names.

**Tech Stack:** Electron 45, Vite 8, React 19, TypeScript 7, Tailwind CSS 4, Framer Motion, electron-store, electron-builder, NSIS, Tauri 2, Rust, reqwest, sha2, GitHub Actions, Vitest, Sharp, png-to-ico.

**Spec:** `docs/superpowers/specs/2026-12-02-nyxa-distribution-design.md`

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
- Use TDD for behavior changes. Visual asset tasks use generated-artifact inspection and metadata checks instead of unit tests.
- Keep animation on the compositor with transform/opacity, cap canvas DPR at 2, pause animation loops while the window is hidden, and never animate full-window blur or use per-frame React state.

---

### Task 1: Refresh the Nyxa mark and generate the GitHub banner

**Files:**
- Modify: `public/assets/nyxa-mark.svg`
- Create: `public/assets/nyxa-banner-art.png`
- Create: `public/assets/nyxa-github-banner.png`
- Create: `public/assets/nyxa-github-banner.svg`
- Create: `build/icon.ico`
- Create: `scripts/render-brand-assets.mjs`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Consumes: existing `public/assets/yosemite-night.jpg` and monochrome palette.
- Produces: `public/assets/nyxa-mark.png`, `public/assets/nyxa-mark-tray.png`, `public/assets/nyxa-mark-16.png`, `public/assets/nyxa-mark-32.png`, `public/assets/nyxa-mark-64.png`, `public/assets/nyxa-mark-256.png`, `build/icon.ico`, and the GitHub banner assets.

- [ ] **Step 1: Invoke the imagegen skill and generate banner art**

Use the `imagegen` skill with a 2560×1440 prompt for a cinematic monochrome mountain-night panorama, star field, low fog, dark left and center negative space for a wordmark, glass-like mountain highlights, no text, no logos, no color, no neon, no purple, no RGB, and no watermark. Save the result as `public/assets/nyxa-banner-art.png`.

- [ ] **Step 2: Replace the SVG mark with the crystalline N/mountain design**

Write `public/assets/nyxa-mark.svg` with this complete structure:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none">
  <defs>
    <linearGradient id="nyxa-glass" x1="48" y1="34" x2="210" y2="222" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F5F5F5" stop-opacity=".26"/>
      <stop offset=".48" stop-color="#F5F5F5" stop-opacity=".04"/>
      <stop offset="1" stop-color="#F5F5F5" stop-opacity=".16"/>
    </linearGradient>
    <linearGradient id="nyxa-rim" x1="70" y1="42" x2="190" y2="214" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F5F5F5" stop-opacity=".82"/>
      <stop offset=".5" stop-color="#A1A1AA" stop-opacity=".18"/>
      <stop offset="1" stop-color="#F5F5F5" stop-opacity=".52"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="58" fill="#0A0A0B"/>
  <rect x="1" y="1" width="254" height="254" rx="57" stroke="#F5F5F5" stroke-opacity=".14" stroke-width="2"/>
  <path d="M128 34L214 112L188 204H68L42 112L128 34Z" fill="url(#nyxa-glass)" stroke="url(#nyxa-rim)" stroke-width="2"/>
  <path d="M78 178V78L178 178V78" stroke="#F5F5F5" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M78 128L128 78L178 128" stroke="#F5F5F5" stroke-opacity=".34" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M60 112H86" stroke="#F5F5F5" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
  <path d="M170 112H196" stroke="#F5F5F5" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
</svg>
```

- [ ] **Step 3: Add deterministic asset rendering dependencies and script**

Run:

```bash
npm install --save-dev sharp png-to-ico
```

Create `scripts/render-brand-assets.mjs`:

```js
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = process.cwd();
const assets = path.join(root, 'public', 'assets');
const build = path.join(root, 'build');
await mkdir(build, { recursive: true });

const svg = await readFile(path.join(assets, 'nyxa-mark.svg'));
const sizes = [16, 32, 64, 256];
const pngBuffers = new Map();

for (const size of sizes) {
  const png = await sharp(svg).resize(size, size).png().toBuffer();
  pngBuffers.set(size, png);
  await writeFile(path.join(assets, `nyxa-mark-${size}.png`), png);
}

await writeFile(path.join(assets, 'nyxa-mark.png'), pngBuffers.get(256));
await writeFile(path.join(assets, 'nyxa-mark-tray.png'), pngBuffers.get(32));
await writeFile(path.join(build, 'icon.ico'), await pngToIco([...pngBuffers.values()]));

const bannerSvg = `
<svg width="2560" height="1440" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0A0A0B" stop-opacity=".88"/>
      <stop offset=".48" stop-color="#0A0A0B" stop-opacity=".18"/>
      <stop offset="1" stop-color="#0A0A0B" stop-opacity=".42"/>
    </linearGradient>
  </defs>
  <rect width="2560" height="1440" fill="#0A0A0B"/>
  <image href="${path.join(assets, 'nyxa-banner-art.png').replaceAll('\\', '/')}" width="2560" height="1440" preserveAspectRatio="xMidYMid slice"/>
  <rect width="2560" height="1440" fill="url(#fade)"/>
  <g transform="translate(170 526)">
    <rect width="150" height="150" rx="34" fill="#0A0A0B" fill-opacity=".72" stroke="#F5F5F5" stroke-opacity=".24"/>
    <image href="${path.join(assets, 'nyxa-mark.svg').replaceAll('\\', '/')}" width="150" height="150"/>
  </g>
  <text x="360" y="636" fill="#F5F5F5" font-family="Inter, Arial, sans-serif" font-size="138" font-weight="650" letter-spacing="-8">Nyxa</text>
  <text x="366" y="710" fill="#A1A1AA" font-family="Inter, Arial, sans-serif" font-size="38" letter-spacing="1">Launch cleaner. Run smoother.</text>
</svg>`;

await writeFile(path.join(assets, 'nyxa-github-banner.svg'), bannerSvg);
await sharp(bannerSvg).resize(2560, 1440).png().toFile(path.join(assets, 'nyxa-github-banner.png'));
```

Add this package script:

```json
"assets:brand": "node scripts/render-brand-assets.mjs"
```

- [ ] **Step 4: Render and inspect the assets**

Run:

```bash
npm run assets:brand
node --input-type=module -e "import sharp from 'sharp'; for (const file of ['public/assets/nyxa-mark.png','public/assets/nyxa-mark-tray.png','build/icon.ico','public/assets/nyxa-github-banner.png']) { const meta = await sharp(file).metadata(); console.log(file, meta.width, meta.height, meta.format); }"
```

Use the Read tool on `public/assets/nyxa-github-banner.png`, `public/assets/nyxa-mark.png`, and `build/icon.ico`. Confirm the banner is monochrome, the wordmark is accurate, the mark is crisp at 32px, and the icon has multiple embedded sizes.

- [ ] **Step 5: Commit**

```bash
git add public/assets scripts/render-brand-assets.mjs package.json package-lock.json build/icon.ico
git commit -m "feat: refresh Nyxa brand assets and GitHub banner"
```

### Task 2: Build the liquid-glass home screen

**Files:**
- Create: `src/renderer/src/lib/glass.ts`
- Create: `src/renderer/src/hooks/usePointerGlass.ts`
- Create: `src/renderer/src/components/GlassPanel.tsx`
- Modify: `src/renderer/src/components/BackgroundScene.tsx`
- Modify: `src/renderer/src/components/Hero.tsx`
- Modify: `src/renderer/src/components/Sidebar.tsx`
- Modify: `src/renderer/src/components/StatusBar.tsx`
- Modify: `src/renderer/src/components/LaunchButton.tsx`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/styles.css`
- Create: `tests/glass.test.ts`

**Interfaces:**
- Consumes: existing `NyxaSettings`, `LaunchStatus`, and app context.
- Produces: `getGlassPoint(clientX, clientY, bounds)`, `usePointerGlass<T extends HTMLElement>()`, and `GlassPanel`.

- [ ] **Step 1: Write the failing glass-coordinate test**

Create `tests/glass.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getGlassPoint } from '../src/renderer/src/lib/glass';

describe('getGlassPoint', () => {
  const bounds = { left: 100, top: 50, width: 200, height: 100 };

  it('maps the center to zero', () => {
    expect(getGlassPoint(200, 100, bounds)).toEqual({ x: 0, y: 0 });
  });

  it('maps corners to the clamped -1 and 1 range', () => {
    expect(getGlassPoint(100, 50, bounds)).toEqual({ x: -1, y: -1 });
    expect(getGlassPoint(300, 150, bounds)).toEqual({ x: 1, y: 1 });
  });

  it('clamps pointer positions outside the panel', () => {
    expect(getGlassPoint(0, 0, bounds)).toEqual({ x: -1, y: -1 });
    expect(getGlassPoint(500, 500, bounds)).toEqual({ x: 1, y: 1 });
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
npm test -- tests/glass.test.ts
```

Expected: FAIL because `src/renderer/src/lib/glass.ts` does not exist.

- [ ] **Step 3: Implement the coordinate helper**

Create `src/renderer/src/lib/glass.ts`:

```ts
export interface GlassPoint {
  x: number;
  y: number;
}

export interface GlassBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getGlassPoint(clientX: number, clientY: number, bounds: GlassBounds): GlassPoint {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 };
  }
  const x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
  const y = ((clientY - bounds.top) / bounds.height) * 2 - 1;
  return {
    x: Math.max(-1, Math.min(1, x)),
    y: Math.max(-1, Math.min(1, y)),
  };
}
```

- [ ] **Step 4: Implement the pointer hook without React state updates**

Create `src/renderer/src/hooks/usePointerGlass.ts`:

```ts
import { useEffect, useRef } from 'react';
import { getGlassPoint } from '../lib/glass';

export function usePointerGlass<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let opacity = 0;
    let frame = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      opacity += ((targetX || targetY ? 1 : 0) - opacity) * 0.08;
      element.style.setProperty('--glass-x', currentX.toFixed(4));
      element.style.setProperty('--glass-y', currentY.toFixed(4));
      element.style.setProperty('--glass-opacity', opacity.toFixed(4));
      frame = window.requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (frame === 0) {
        frame = window.requestAnimationFrame(render);
      }
    };

    const handleMove = (event: PointerEvent) => {
      const point = getGlassPoint(event.clientX, event.clientY, element.getBoundingClientRect());
      targetX = point.x;
      targetY = point.y;
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    element.addEventListener('pointermove', handleMove, { passive: true });
    element.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    frame = window.requestAnimationFrame(render);

    return () => {
      element.removeEventListener('pointermove', handleMove);
      element.removeEventListener('pointerleave', handleLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}
```

- [ ] **Step 4b: Pause background animation while the window is hidden**

In both animation effects in `src/renderer/src/components/BackgroundScene.tsx`, add a visibility handler and cleanup. Use this exact pattern in the starfield effect and the equivalent `render` function in the parallax effect:

```ts
const handleVisibilityChange = () => {
  if (document.hidden) {
    window.cancelAnimationFrame(frame);
    frame = 0;
  } else if (frame === 0) {
    frame = window.requestAnimationFrame(tick);
  }
};

document.addEventListener('visibilitychange', handleVisibilityChange);
```

Add `document.removeEventListener('visibilitychange', handleVisibilityChange)` to each effect cleanup. Do not add more canvas layers or animate blur.

- [ ] **Step 5: Add the glass panel primitive**

Create `src/renderer/src/components/GlassPanel.tsx`:

```tsx
import type { ComponentPropsWithoutRef } from 'react';
import { usePointerGlass } from '../hooks/usePointerGlass';

export function GlassPanel({ className = '', children, ...props }: ComponentPropsWithoutRef<'div'>) {
  const ref = usePointerGlass<HTMLDivElement>();
  return (
    <div ref={ref} className={`glass-panel ${className}`} {...props}>
      <span className="glass-specular" aria-hidden="true" />
      {children}
    </div>
  );
}
```

- [ ] **Step 6: Restructure the hero into the glass command deck**

Replace the outer `motion.section` in `src/renderer/src/components/Hero.tsx` with a `motion.div` that renders `GlassPanel`. Keep the existing status, target name, tagline, copy, actions, and preference chips. Add a small `hero-signal` element before the status row:

```tsx
<div className="hero-signal" aria-hidden="true">
  <span />
  <span />
  <span />
</div>
```

Apply `className="hero glass-panel"` to the panel wrapper and keep `aria-labelledby="hero-title"` on the inner content container.

- [ ] **Step 7: Apply glass treatment to navigation and status**

In `src/renderer/src/components/Sidebar.tsx`, add `glass-panel sidebar-glass` to the `<aside>` class list. In `src/renderer/src/components/StatusBar.tsx`, wrap the existing status content in `GlassPanel` with `className="status-bar glass-panel"`. In `src/renderer/src/components/LaunchButton.tsx`, add `launch-button-glass` to the existing `launch-button` class list.

- [ ] **Step 8: Add the glass tokens and surface styles**

Add these tokens to `:root` in `src/renderer/src/styles.css`:

```css
:root {
  --glass-bg: rgba(18, 18, 20, 0.58);
  --glass-bg-strong: rgba(12, 12, 14, 0.78);
  --glass-border: rgba(245, 245, 245, 0.14);
  --glass-highlight: rgba(245, 245, 245, 0.32);
  --glass-shadow: 0 24px 80px rgba(0, 0, 0, 0.38);
}
```

Add these complete rules:

```css
.glass-panel {
  --glass-x: 0;
  --glass-y: 0;
  --glass-opacity: 0;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--glass-border);
  background:
    linear-gradient(135deg, rgba(245, 245, 245, 0.055), transparent 34%),
    var(--glass-bg);
  box-shadow:
    inset 0 1px 0 rgba(245, 245, 245, 0.08),
    inset 0 -1px 0 rgba(0, 0, 0, 0.28),
    var(--glass-shadow);
  backdrop-filter: blur(26px) saturate(118%);
  -webkit-backdrop-filter: blur(26px) saturate(118%);
}

.glass-panel::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: radial-gradient(
    420px circle at calc(50% + var(--glass-x) * 34%) calc(50% + var(--glass-y) * 28%),
    rgba(245, 245, 245, calc(0.09 * var(--glass-opacity))),
    transparent 58%
  );
  content: "";
  pointer-events: none;
}

.glass-panel > * {
  position: relative;
  z-index: 1;
}

.glass-specular {
  position: absolute;
  inset: -1px;
  z-index: 2;
  border-radius: inherit;
  background: linear-gradient(
    115deg,
    transparent 20%,
    rgba(245, 245, 245, calc(0.16 * var(--glass-opacity))) 44%,
    transparent 58%
  );
  transform: translateX(calc((var(--glass-x) + 1) * 3%));
  pointer-events: none;
}

.hero {
  width: min(760px, calc(100% - 48px));
  margin-left: clamp(24px, 6vw, 92px);
  padding: clamp(28px, 4vw, 52px);
  border-radius: 30px;
}

.hero-signal {
  display: flex;
  gap: 5px;
  margin-bottom: 22px;
}

.hero-signal span {
  width: 22px;
  height: 3px;
  border-radius: 999px;
  background: rgba(245, 245, 245, 0.18);
}

.hero-signal span:first-child {
  width: 42px;
  background: rgba(245, 245, 245, 0.72);
}

.sidebar-glass {
  border-right-color: rgba(245, 245, 245, 0.1);
  background: rgba(10, 10, 11, 0.54);
}

.status-bar {
  border-radius: 18px;
  background: var(--glass-bg-strong);
}

.launch-button-glass {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    0 16px 44px rgba(0, 0, 0, 0.3);
}
```

Update the existing `.hero`, `.sidebar`, `.status-bar`, and `.launch-button` rules so they do not override the new glass background, border, or shadow declarations.

- [ ] **Step 9: Run tests and build**

```bash
npm test -- tests/glass.test.ts
npm run typecheck
npm run build
```

Expected: all commands pass.

- [ ] **Step 10: Runtime visual verification**

Start the built app with `npx electron . --remote-debugging-port=9222`. Capture 1280×800 and 900×600 screenshots. Confirm the mountain background remains visible, text contrast is strong, the launch button is the brightest surface, there is no overflow, and reduced-motion mode removes pointer specular motion.

- [ ] **Step 11: Commit**

```bash
git add src/renderer/src tests/glass.test.ts
git commit -m "feat: add monochrome liquid glass home screen"
```

### Task 3: Extend the glass system to settings and preserve accessibility

**Files:**
- Create: `src/renderer/src/lib/settings-tabs.ts`
- Create: `tests/settings-tabs.test.ts`
- Modify: `src/renderer/src/context/AppContext.tsx`
- Modify: `src/renderer/src/components/SettingsTabs.tsx`
- Modify: `src/renderer/src/components/SettingsModal.tsx`
- Modify: `src/renderer/src/components/SettingsContent.tsx`
- Modify: `src/renderer/src/components/Toggle.tsx`
- Modify: `src/renderer/src/components/Select.tsx`
- Modify: `src/renderer/src/components/SegmentedControl.tsx`
- Modify: `src/renderer/src/styles.css`

**Interfaces:**
- Consumes: existing settings context and modal focus trap.
- Produces: `SettingsTabId`, `SETTINGS_TABS`, and `getNextTabIndex(current, key, length)`.

- [ ] **Step 1: Write the failing tab-navigation test**

Create `tests/settings-tabs.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getNextTabIndex } from '../src/renderer/src/lib/settings-tabs';

describe('getNextTabIndex', () => {
  it('moves forward and wraps', () => {
    expect(getNextTabIndex(0, 'ArrowDown', 5)).toBe(1);
    expect(getNextTabIndex(4, 'ArrowDown', 5)).toBe(0);
  });

  it('moves backward and wraps', () => {
    expect(getNextTabIndex(0, 'ArrowUp', 5)).toBe(4);
    expect(getNextTabIndex(3, 'ArrowLeft', 5)).toBe(2);
  });

  it('supports Home and End', () => {
    expect(getNextTabIndex(3, 'Home', 5)).toBe(0);
    expect(getNextTabIndex(3, 'End', 5)).toBe(4);
  });

  it('returns the current index for unrelated keys', () => {
    expect(getNextTabIndex(2, 'Enter', 5)).toBe(2);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
npm test -- tests/settings-tabs.test.ts
```

Expected: FAIL because `src/renderer/src/lib/settings-tabs.ts` does not exist.

- [ ] **Step 3: Implement the tab helper and shared tab type**

Create `src/renderer/src/lib/settings-tabs.ts`:

```ts
export type SettingsTabId = 'general' | 'performance' | 'launch' | 'appearance' | 'about';

export const SETTINGS_TABS: ReadonlyArray<{ id: SettingsTabId; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'performance', label: 'Performance' },
  { id: 'launch', label: 'Launch' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'about', label: 'About' },
];

export function getNextTabIndex(current: number, key: string, length: number): number {
  if (length <= 0) {
    return 0;
  }
  if (key === 'ArrowDown' || key === 'ArrowRight') {
    return (current + 1) % length;
  }
  if (key === 'ArrowUp' || key === 'ArrowLeft') {
    return (current - 1 + length) % length;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return length - 1;
  }
  return current;
}
```

- [ ] **Step 4: Use the helper in the tab keyboard handler**

In `src/renderer/src/context/AppContext.tsx`, replace the local `SettingsTab` union with:

```ts
import type { SettingsTabId } from '../lib/settings-tabs';
export type SettingsTab = SettingsTabId;
```

In `src/renderer/src/components/SettingsTabs.tsx`, import `getNextTabIndex` and replace the keyboard branch with:

```tsx
const nextIndex = getNextTabIndex(index, event.key, tabs.length);
if (nextIndex === index && !['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
  return;
}
event.preventDefault();
const nextTab = tabs[nextIndex];
openSettings(nextTab.id);
window.requestAnimationFrame(() => {
  document.getElementById(`settings-tab-${nextTab.id}`)?.focus();
});
```

- [ ] **Step 5: Restyle the modal and controls with glass tokens**

Add `glass-panel settings-panel-glass` to the settings panel class. Add these complete rules to `src/renderer/src/styles.css`:

```css
.settings-panel-glass {
  border-color: rgba(245, 245, 245, 0.16);
  background:
    linear-gradient(135deg, rgba(245, 245, 245, 0.06), transparent 30%),
    rgba(12, 12, 14, 0.82);
  box-shadow:
    inset 0 1px 0 rgba(245, 245, 245, 0.1),
    0 36px 120px rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(34px) saturate(120%);
  -webkit-backdrop-filter: blur(34px) saturate(120%);
}

.settings-tab {
  border: 1px solid transparent;
  transition:
    color 160ms ease,
    background-color 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.settings-tab:hover:not(.is-active) {
  border-color: rgba(245, 245, 245, 0.08);
  background: rgba(245, 245, 245, 0.035);
}

.settings-tab.is-active {
  border-color: rgba(245, 245, 245, 0.12);
  background: linear-gradient(135deg, rgba(245, 245, 245, 0.1), rgba(245, 245, 245, 0.035));
  box-shadow: inset 0 1px 0 rgba(245, 245, 245, 0.08);
}

.text-input,
.select-control {
  border-color: rgba(245, 245, 245, 0.12);
  background: rgba(245, 245, 245, 0.035);
  box-shadow: inset 0 1px 0 rgba(245, 245, 245, 0.035);
}

.text-input:focus,
.select-control:focus {
  border-color: rgba(245, 245, 245, 0.28);
  background: rgba(245, 245, 245, 0.055);
}

.segmented-control {
  border-color: rgba(245, 245, 245, 0.1);
  background: rgba(0, 0, 0, 0.24);
  box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.28);
}

.segmented-option.is-active {
  background: linear-gradient(135deg, rgba(245, 245, 245, 0.14), rgba(245, 245, 245, 0.07));
  box-shadow:
    inset 0 1px 0 rgba(245, 245, 245, 0.12),
    0 4px 14px rgba(0, 0, 0, 0.22);
}
```

Update class names in `SettingsModal.tsx`, `Toggle.tsx`, `Select.tsx`, and `SegmentedControl.tsx` only where required to match the selectors above. Keep all existing ARIA attributes, focus restoration, Escape handling, and disabled states.

- [ ] **Step 6: Add reduced-motion guards**

Append this complete rule block:

```css
@media (prefers-reduced-motion: reduce) {
  .glass-specular {
    display: none;
  }

  .glass-panel,
  .settings-tab,
  .text-input,
  .select-control,
  .segmented-option {
    transition-duration: 0.01ms !important;
  }
}

html[data-motion="reduced"] .glass-specular {
  display: none;
}

html[data-motion="reduced"] .glass-panel,
html[data-motion="reduced"] .settings-tab,
html[data-motion="reduced"] .text-input,
html[data-motion="reduced"] .select-control,
html[data-motion="reduced"] .segmented-option {
  transition-duration: 0.01ms !important;
}
```

- [ ] **Step 7: Run tests, typecheck, and build**

```bash
npm test -- tests/settings-tabs.test.ts
npm run typecheck
npm run build
```

Expected: all commands pass.

- [ ] **Step 8: Runtime accessibility verification**

Open Settings in the built Electron app. Verify focus moves to the close button, Arrow keys wrap across tabs, Home and End work, Escape closes and restores focus, Tab stays inside the dialog, all controls remain readable, and the 900×600 layout has no overflow.

- [ ] **Step 9: Commit**

```bash
git add src/renderer/src tests/settings-tabs.test.ts
git commit -m "feat: extend liquid glass styling to settings"
```

### Task 4: Add the Windows offline installer and release checksums

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `electron-builder.yml`
- Create: `scripts/lib/checksums.mjs`
- Create: `scripts/generate-checksums.mjs`
- Create: `tests/checksums.test.ts`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `dist/`, `dist-electron/`, `public/assets/`, and `build/icon.ico`.
- Produces: `release/Nyxa-Setup-1.1.0.exe` and `release/SHA256SUMS.txt`.

- [ ] **Step 1: Write the failing checksum test**

Create `tests/checksums.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { formatChecksums } from '../scripts/lib/checksums.mjs';

describe('formatChecksums', () => {
  it('formats deterministic SHA-256 lines sorted by file name', () => {
    const entries = [
      { file: 'Nyxa-Setup-1.1.0.exe', hash: 'b'.repeat(64) },
      { file: 'Nyxa-Online-Setup.exe', hash: 'a'.repeat(64) },
    ];
    expect(formatChecksums(entries)).toBe(
      `${'a'.repeat(64)}  Nyxa-Online-Setup.exe\n${'b'.repeat(64)}  Nyxa-Setup-1.1.0.exe\n`,
    );
  });

  it('rejects malformed hashes', () => {
    expect(() => formatChecksums([{ file: 'bad.exe', hash: 'abc' }])).toThrow(
      'SHA-256 hash must contain 64 hexadecimal characters.',
    );
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
npm test -- tests/checksums.test.ts
```

Expected: FAIL because `scripts/lib/checksums.mjs` does not exist.

- [ ] **Step 3: Implement checksum formatting and generation**

Create `scripts/lib/checksums.mjs`:

```js
export function formatChecksums(entries) {
  const lines = entries
    .map(({ file, hash }) => {
      if (!/^[a-fA-F0-9]{64}$/.test(hash)) {
        throw new Error('SHA-256 hash must contain 64 hexadecimal characters.');
      }
      return `${hash.toLowerCase()}  ${file}`;
    })
    .sort((a, b) => a.localeCompare(b));
  return `${lines.join('\n')}\n`;
}
```

Create `scripts/generate-checksums.mjs`:

```js
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { formatChecksums } from './lib/checksums.mjs';

const releaseDir = path.join(process.cwd(), 'release');
const files = (await readdir(releaseDir)).filter((file) => file.toLowerCase().endsWith('.exe')).sort();
const entries = await Promise.all(
  files.map(async (file) => ({
    file,
    hash: createHash('sha256').update(await readFile(path.join(releaseDir, file))).digest('hex'),
  })),
);
await writeFile(path.join(releaseDir, 'SHA256SUMS.txt'), formatChecksums(entries), 'utf8');
console.log(`Wrote checksums for ${entries.length} executable(s).`);
```

- [ ] **Step 4: Add electron-builder and package scripts**

Run:

```bash
npm install --save-dev electron-builder
```

Set `version` to `1.1.0` in `package.json` and add:

```json
"package:win": "npm run build && electron-builder --win nsis --publish never",
"checksums": "node scripts/generate-checksums.mjs"
```

Run `npm install` to update the lockfile.

- [ ] **Step 5: Create electron-builder configuration**

Create `electron-builder.yml`:

```yaml
appId: com.nyxa.launcher
productName: Nyxa
artifactName: Nyxa-Setup-${version}.${ext}
directories:
  output: release
files:
  - dist/**/*
  - dist-electron/**/*
  - public/assets/**/*
  - package.json
asar: true
win:
  target:
    - target: nsis
      arch:
        - x64
  icon: build/icon.ico
nsis:
  oneClick: false
  perMachine: false
  allowToChangeInstallationDirectory: true
  installerIcon: build/icon.ico
  uninstallDisplayName: Nyxa
  deleteAppDataOnUninstall: false
publish:
  provider: github
  owner: z1xz277
  repo: nyxa-launcher
```

Append to `.gitignore`:

```gitignore
setup/node_modules
setup/dist
setup/src-tauri/target
setup/src-tauri/gen/schemas
setup/public/assets
*.exe
*.blockmap
```

- [ ] **Step 6: Run tests and package the app**

```bash
npm test -- tests/checksums.test.ts
npm run package:win
npm run checksums
```

Expected: `release/Nyxa-Setup-1.1.0.exe`, `release/win-unpacked/Nyxa.exe`, and `release/SHA256SUMS.txt` exist.

- [ ] **Step 7: Inspect the installer**

Run:

```bash
7z l release/Nyxa-Setup-1.1.0.exe | head -40
```

If 7-Zip is unavailable, use `where.exe 7z` and report the inspection limitation. Launch `release/win-unpacked/Nyxa.exe` with remote debugging and repeat the 1280×800 and 900×600 smoke checks.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json electron-builder.yml scripts tests/checksums.test.ts .gitignore
git commit -m "feat: add Windows installer and release checksums"
```

### Task 5: Scaffold the Tauri setup app and implement release-domain logic

**Files:**
- Create: `setup/package.json`
- Create: `setup/tsconfig.json`
- Create: `setup/vite.config.ts`
- Create: `setup/index.html`
- Create: `setup/src/main.ts`
- Create: `setup/src/styles.css`
- Create: `setup/src-tauri/Cargo.toml`
- Create: `setup/src-tauri/build.rs`
- Create: `setup/src-tauri/tauri.conf.json`
- Create: `setup/src-tauri/capabilities/default.json`
- Create: `setup/src-tauri/src/main.rs`
- Create: `setup/src-tauri/src/lib.rs`
- Create: `setup/src-tauri/src/release.rs`

**Interfaces:**
- Consumes: GitHub Releases JSON and SHA-256 checksum text.
- Produces: `Release`, `ReleaseAsset`, `ReleaseError`, `select_installer_asset`, `parse_checksums`, `verify_checksum`, and `validate_https`.

- [ ] **Step 1: Create the setup package and Tauri configuration**

Create `setup/package.json`:

```json
{
  "name": "nyxa-online-setup",
  "version": "1.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "assets:sync": "node scripts/sync-assets.mjs",
    "dev": "npm run assets:sync && vite",
    "build": "npm run assets:sync && tsc && vite build",
    "test": "vitest run",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "@tauri-apps/plugin-opener": "^2.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.0.0",
    "typescript": "^7.0.2",
    "vite": "^8.4.1",
    "vitest": "^5.1.2"
  }
}
```

Create `setup/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true
  },
  "include": ["src"]
}
```

Create `setup/vite.config.ts`:

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
```

Create `setup/src-tauri/Cargo.toml`:

```toml
[package]
name = "nyxa-online-setup"
version = "1.1.0"
description = "Nyxa online setup"
edition = "2021"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
reqwest = { version = "0.12", default-features = false, features = ["json", "rustls-tls", "stream"] }
tokio = { version = "1", features = ["fs", "process"] }
futures-util = "0.3"
sha2 = "0.10"
thiserror = "2"
url = "2"
tauri-plugin-opener = "2"
```

Create `setup/src-tauri/build.rs`:

```rust
fn main() {
    tauri_build::build();
}
```

Create `setup/src-tauri/tauri.conf.json`:

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Nyxa Setup",
  "version": "1.1.0",
  "identifier": "com.nyxa.setup",
  "build": {
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build",
    "devUrl": "http://localhost:1420",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "Nyxa Setup",
        "width": 480,
        "height": 680,
        "minWidth": 480,
        "minHeight": 680,
        "decorations": false,
        "transparent": true,
        "resizable": false,
        "center": true
      }
    ],
    "security": {
      "csp": "default-src 'self'; img-src 'self' asset: http://asset.local; style-src 'self' 'unsafe-inline'; connect-src ipc: http://ipc.local"
    }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis"],
    "icon": ["icons/icon.ico"],
    "windows": {
      "nsis": {
        "installMode": "currentUser"
      }
    }
  }
}
```

Create `setup/src-tauri/capabilities/default.json`:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "main-capability",
  "description": "Permissions for the Nyxa setup window",
  "windows": ["main"],
  "permissions": [
    "core:window:default",
    "core:window:allow-close",
    "core:window:allow-minimize",
    "core:window:allow-start-dragging",
    "opener:allow-open-url"
  ]
}
```

Create `setup/src-tauri/icons/icon.ico` by copying the verified `build/icon.ico` from Task 1:

```bash
mkdir -p setup/src-tauri/icons
cp build/icon.ico setup/src-tauri/icons/icon.ico
```

Create `setup/src-tauri/src/main.rs`:

```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    nyxa_online_setup_lib::run();
}
```

- [ ] **Step 2: Write failing Rust tests for release selection and checksums**

Create `setup/src-tauri/src/release.rs` with tests first:

```rust
use super::*;

fn release_with_assets(names: &[&str]) -> Release {
    Release {
        assets: names
            .iter()
            .map(|name| ReleaseAsset {
                name: (*name).to_string(),
                browser_download_url: format!("https://github.com/z1xz277/nyxa-launcher/releases/download/v1.1.0/{name}"),
            })
            .collect(),
    }
}

#[test]
fn selects_versioned_installer_and_ignores_online_setup() {
    let release = release_with_assets(&["Nyxa-Online-Setup.exe", "SHA256SUMS.txt", "Nyxa-Setup-1.1.0.exe"]);
    let asset = select_installer_asset(&release).unwrap();
    assert_eq!(asset.name, "Nyxa-Setup-1.1.0.exe");
}

#[test]
fn rejects_release_without_installer() {
    let release = release_with_assets(&["Nyxa-Online-Setup.exe", "SHA256SUMS.txt"]);
    assert!(select_installer_asset(&release).is_err());
}

#[test]
fn parses_checksum_lines() {
    let checksums = parse_checksums(&format!("{}  Nyxa-Setup-1.1.0.exe\n", "a".repeat(64)));
    assert_eq!(checksums.get("Nyxa-Setup-1.1.0.exe").unwrap(), &"a".repeat(64));
}

#[test]
fn verifies_matching_and_rejects_mismatching_bytes() {
    let expected = sha256_hex(b"nyxa");
    assert!(verify_checksum(b"nyxa", &expected));
    assert!(!verify_checksum(b"nyxb", &expected));
}

#[test]
fn rejects_non_https_urls() {
    assert!(validate_https("http://github.com/z1xz277/nyxa-launcher").is_err());
    assert!(validate_https("https://github.com/z1xz277/nyxa-launcher").is_ok());
}
```

- [ ] **Step 3: Run the Rust tests and verify they fail**

```bash
cd setup/src-tauri
cargo test
```

Expected: FAIL because the release types and functions are not implemented.

- [ ] **Step 4: Implement the release domain module**

Replace `setup/src-tauri/src/release.rs` with the tests plus this implementation:

```rust
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use thiserror::Error;
use url::Url;

pub const REPO_OWNER: &str = "z1xz277";
pub const REPO_NAME: &str = "nyxa-launcher";
pub const INSTALLER_PREFIX: &str = "Nyxa-Setup-";
pub const INSTALLER_SUFFIX: &str = ".exe";
pub const CHECKSUMS_NAME: &str = "SHA256SUMS.txt";

#[derive(Debug, Clone, Deserialize)]
pub struct Release {
    pub assets: Vec<ReleaseAsset>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ReleaseAsset {
    pub name: String,
    pub browser_download_url: String,
}

#[derive(Debug, Error)]
pub enum ReleaseError {
    #[error("The latest release does not contain a Nyxa installer.")]
    InstallerNotFound,
    #[error("The release does not contain SHA256SUMS.txt.")]
    ChecksumsNotFound,
    #[error("The release URL must use HTTPS.")]
    InsecureUrl,
    #[error("The release URL is invalid.")]
    InvalidUrl,
    #[error("The installer checksum does not match.")]
    ChecksumMismatch,
}

pub fn select_installer_asset(release: &Release) -> Result<&ReleaseAsset, ReleaseError> {
    release
        .assets
        .iter()
        .find(|asset| {
            asset.name.starts_with(INSTALLER_PREFIX)
                && asset.name.ends_with(INSTALLER_SUFFIX)
                && asset.name != "Nyxa-Online-Setup.exe"
        })
        .ok_or(ReleaseError::InstallerNotFound)
}

pub fn select_checksums_asset(release: &Release) -> Result<&ReleaseAsset, ReleaseError> {
    release
        .assets
        .iter()
        .find(|asset| asset.name == CHECKSUMS_NAME)
        .ok_or(ReleaseError::ChecksumsNotFound)
}

pub fn parse_checksums(text: &str) -> HashMap<String, String> {
    text.lines()
        .filter_map(|line| {
            let mut parts = line.split_whitespace();
            let hash = parts.next()?;
            let file = parts.next()?;
            if hash.len() == 64 && hash.chars().all(|character| character.is_ascii_hexdigit()) {
                Some((file.to_string(), hash.to_ascii_lowercase()))
            } else {
                None
            }
        })
        .collect()
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

pub fn verify_checksum(bytes: &[u8], expected: &str) -> bool {
    sha256_hex(bytes).eq_ignore_ascii_case(expected.trim())
}

pub fn validate_https(value: &str) -> Result<Url, ReleaseError> {
    let url = Url::parse(value).map_err(|_| ReleaseError::InvalidUrl)?;
    if url.scheme() != "https" {
        return Err(ReleaseError::InsecureUrl);
    }
    Ok(url)
}
```

- [ ] **Step 5: Register the module and run tests**

Create `setup/src-tauri/src/lib.rs`:

```rust
mod release;

pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("failed to run Nyxa Setup");
}
```

Run:

```bash
cd setup/src-tauri
cargo test
```

Expected: all five tests pass.

- [ ] **Step 6: Commit**

```bash
git add setup
git commit -m "feat: scaffold Tauri setup and release domain logic"
```

### Task 6: Implement setup download, verification, and installer handoff

**Files:**
- Create: `setup/src-tauri/src/commands.rs`
- Create: `setup/src-tauri/src/download.rs`
- Create: `tests/setup-handoff.test.ts`
- Modify: `setup/src-tauri/src/lib.rs`
- Modify: `setup/src-tauri/Cargo.toml`

**Interfaces:**
- Consumes: `release::{Release, ReleaseAsset, select_installer_asset, select_checksums_asset, parse_checksums, verify_checksum, validate_https}`.
- Produces: Tauri commands `fetch_release`, `download_installer`, `verify_installer`, and `launch_installer`; `DownloadResult`; `ReleaseDto`.

- [ ] **Step 1: Write the failing handoff test**

Create `tests/setup-handoff.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { installerArgs } from '../setup/src/lib/installer';

describe('installerArgs', () => {
  it('uses only the NSIS silent flag', () => {
    expect(installerArgs()).toEqual(['/S']);
  });

  it('returns a fresh array for each call', () => {
    const first = installerArgs();
    first.push('/D=C:/tmp');
    expect(installerArgs()).toEqual(['/S']);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
npm test -- tests/setup-handoff.test.ts
```

Expected: FAIL because `setup/src/lib/installer.ts` does not exist.

- [ ] **Step 3: Implement the shared installer argument helper**

Create `setup/src/lib/installer.ts`:

```ts
export function installerArgs(): string[] {
  return ['/S'];
}
```

This helper documents the fixed handoff contract for UI tests and review. The Rust launcher uses the equivalent fixed `"/S"` argument and never accepts arbitrary arguments from the frontend.

- [ ] **Step 4: Write failing Rust content-type tests**

Create `setup/src-tauri/src/download.rs` with tests only:

```rust
#[cfg(test)]
mod tests {
    use super::content_type_is_allowed;

    #[test]
    fn accepts_expected_executable_and_text_types() {
        assert!(content_type_is_allowed(Some("application/octet-stream"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("text/plain; charset=utf-8"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("application/x-msdownload"), &["application/octet-stream", "application/x-msdownload"]));
    }

    #[test]
    fn rejects_missing_and_unexpected_content_types() {
        assert!(!content_type_is_allowed(None, &["application/octet-stream"]));
        assert!(!content_type_is_allowed(Some("text/html"), &["application/octet-stream"]));
    }
}
```

- [ ] **Step 5: Run the Rust test and verify it fails**

```bash
cd setup/src-tauri
cargo test content_type
```

Expected: FAIL because `content_type_is_allowed` is not defined.

- [ ] **Step 6: Implement the bounded streaming downloader**

Replace `setup/src-tauri/src/download.rs` with:

```rust
use futures_util::StreamExt;
use reqwest::redirect::Policy;
use sha2::{Digest, Sha256};
use std::io::Read;
use std::path::{Path, PathBuf};
use tauri::{Emitter, Manager};
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

pub const MAX_INSTALLER_BYTES: u64 = 512 * 1024 * 1024;

pub struct DownloadedFile {
    pub path: PathBuf,
    pub size: u64,
    pub sha256: String,
}

pub fn content_type_is_allowed(value: Option<&str>, allowed: &[&str]) -> bool {
    value
        .and_then(|header| header.split(';').next())
        .map(|mime| mime.trim().eq_ignore_ascii_case("") == false && allowed.iter().any(|item| item.eq_ignore_ascii_case(mime.trim())))
        .unwrap_or(false)
}

pub fn http_client() -> Result<reqwest::Client, reqwest::Error> {
    reqwest::Client::builder()
        .user_agent("Nyxa-Setup/1.1.0")
        .redirect(Policy::custom(|attempt| {
            if attempt.previous().iter().all(|url| url.scheme() == "https") {
                reqwest::redirect::Policy::limited(5)
            } else {
                reqwest::redirect::Policy::stop()
            }
        }))
        .build()
}

pub async fn download_to_temp(
    app: &tauri::AppHandle,
    url: &str,
    file_name: &str,
    allowed_content_types: &[&str],
) -> Result<DownloadedFile, String> {
    let url = crate::release::validate_https(url).map_err(|error| error.to_string())?;
    let response = http_client()
        .map_err(|error| error.to_string())?
        .get(url)
        .send()
        .await
        .map_err(|error| error.to_string())?
        .error_for_status()
        .map_err(|error| error.to_string())?;

    let content_type = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok());
    if !content_type_is_allowed(content_type, allowed_content_types) {
        return Err("The server returned an unexpected file type. Download was rejected.".to_string());
    }

    let total = response.content_length().unwrap_or(0);
    if total > MAX_INSTALLER_BYTES {
        return Err("The download exceeded the 512 MB safety limit.".to_string());
    }

    let directory = std::env::temp_dir().join("NyxaSetup");
    tokio::fs::create_dir_all(&directory)
        .await
        .map_err(|error| error.to_string())?;
    let destination = directory.join(file_name);
    let mut file = File::create(&destination)
        .await
        .map_err(|error| error.to_string())?;
    let mut stream = response.bytes_stream();
    let mut downloaded = 0_u64;
    let mut hasher = Sha256::new();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|error| error.to_string())?;
        downloaded += chunk.len() as u64;
        if downloaded > MAX_INSTALLER_BYTES {
            let _ = tokio::fs::remove_file(&destination).await;
            return Err("The download exceeded the 512 MB safety limit.".to_string());
        }
        file.write_all(&chunk)
            .await
            .map_err(|error| error.to_string())?;
        hasher.update(&chunk);
        let _ = app.emit(
            "download-progress",
            serde_json::json!({ "downloaded": downloaded, "total": total }),
        );
    }

    file.flush().await.map_err(|error| error.to_string())?;
    if total > 0 && downloaded != total {
        let _ = tokio::fs::remove_file(&destination).await;
        return Err("The download ended before it was complete.".to_string());
    }

    Ok(DownloadedFile {
        path: destination,
        size: downloaded,
        sha256: format!("{:x}", hasher.finalize()),
    })
}

pub fn hash_file_sync(path: &Path) -> Result<String, String> {
    let mut file = std::fs::File::open(path).map_err(|error| error.to_string())?;
    let mut buffer = [0_u8; 64 * 1024];
    let mut hasher = Sha256::new();
    loop {
        let count = file.read(&mut buffer).map_err(|error| error.to_string())?;
        if count == 0 {
            break;
        }
        hasher.update(&buffer[..count]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

#[cfg(test)]
mod tests {
    use super::content_type_is_allowed;

    #[test]
    fn accepts_expected_executable_and_text_types() {
        assert!(content_type_is_allowed(Some("application/octet-stream"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("text/plain; charset=utf-8"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("application/x-msdownload"), &["application/octet-stream", "application/x-msdownload"]));
    }

    #[test]
    fn rejects_missing_and_unexpected_content_types() {
        assert!(!content_type_is_allowed(None, &["application/octet-stream"]));
        assert!(!content_type_is_allowed(Some("text/html"), &["application/octet-stream"]));
    }
}
```

- [ ] **Step 7: Implement the four Tauri commands**

Create `setup/src-tauri/src/commands.rs`:

```rust
use crate::download::{download_to_temp, hash_file_sync, http_client, MAX_INSTALLER_BYTES};
use crate::release::{
    parse_checksums, select_checksums_asset, select_installer_asset, validate_https, Release,
    CHECKSUMS_NAME, REPO_NAME, REPO_OWNER,
};
use serde::Serialize;
use std::path::Path;
use tauri::AppHandle;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReleaseDto {
    pub version: String,
    pub installer_name: String,
    pub installer_url: String,
    pub checksums_url: String,
    pub release_page: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadResult {
    pub path: String,
    pub size: u64,
    pub checksum: String,
    pub verified: bool,
}

#[tauri::command]
pub async fn fetch_release() -> Result<ReleaseDto, String> {
    let endpoint = format!("https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}/releases/latest");
    let release: Release = http_client()
        .map_err(|error| error.to_string())?
        .get(validate_https(&endpoint).map_err(|error| error.to_string())?)
        .send()
        .await
        .map_err(|error| error.to_string())?
        .error_for_status()
        .map_err(|error| error.to_string())?
        .json()
        .await
        .map_err(|error| error.to_string())?;

    let installer = select_installer_asset(&release).map_err(|error| error.to_string())?;
    let checksums = select_checksums_asset(&release).map_err(|error| error.to_string())?;
    validate_https(&installer.browser_download_url).map_err(|error| error.to_string())?;
    validate_https(&checksums.browser_download_url).map_err(|error| error.to_string())?;
    let version = installer
        .name
        .strip_prefix("Nyxa-Setup-")
        .and_then(|name| name.strip_suffix(".exe"))
        .unwrap_or("latest")
        .to_string();

    Ok(ReleaseDto {
        version,
        installer_name: installer.name.clone(),
        installer_url: installer.browser_download_url.clone(),
        checksums_url: checksums.browser_download_url.clone(),
        release_page: format!("https://github.com/{REPO_OWNER}/{REPO_NAME}/releases/latest"),
    })
}

#[tauri::command]
pub async fn download_installer(
    app: AppHandle,
    installer_url: String,
    checksums_url: String,
    installer_name: String,
) -> Result<DownloadResult, String> {
    if !installer_name.starts_with("Nyxa-Setup-")
        || !installer_name.ends_with(".exe")
        || Path::new(&installer_name).file_name().and_then(|name| name.to_str()) != Some(installer_name.as_str())
    {
        return Err("Unexpected installer asset name.".to_string());
    }

    let checksums = download_to_temp(
        &app,
        &checksums_url,
        CHECKSUMS_NAME,
        &["text/plain", "application/octet-stream"],
    )
    .await?;
    let checksums_text = tokio::fs::read_to_string(&checksums.path)
        .await
        .map_err(|error| error.to_string())?;
    let checksum_map = parse_checksums(&checksums_text);
    let expected = checksum_map
        .get(&installer_name)
        .ok_or_else(|| "SHA256SUMS.txt does not include the selected installer.".to_string())?
        .clone();

    let installer = download_to_temp(
        &app,
        &installer_url,
        &installer_name,
        &["application/octet-stream", "application/x-msdownload"],
    )
    .await?;
    if installer.size > MAX_INSTALLER_BYTES {
        return Err("The installer exceeded the 512 MB safety limit.".to_string());
    }
    if !installer.sha256.eq_ignore_ascii_case(&expected) {
        let _ = tokio::fs::remove_file(&installer.path).await;
        return Err("The installer checksum did not match. Download was rejected.".to_string());
    }

    Ok(DownloadResult {
        path: installer.path.to_string_lossy().to_string(),
        size: installer.size,
        checksum: installer.sha256,
        verified: true,
    })
}

#[tauri::command]
pub fn verify_installer(path: String, expected: String) -> Result<bool, String> {
    let actual = hash_file_sync(Path::new(&path))?;
    Ok(actual.eq_ignore_ascii_case(&expected))
}

#[tauri::command]
pub async fn launch_installer(path: String) -> Result<i32, String> {
    let path = Path::new(&path);
    if !path.is_file() {
        return Err("The verified installer file is missing.".to_string());
    }
    let status = tokio::process::Command::new(path)
        .arg("/S")
        .status()
        .await
        .map_err(|error| error.to_string())?;
    status
        .code()
        .ok_or_else(|| "The installer ended without an exit code.".to_string())
}
```

- [ ] **Step 8: Register commands and the opener plugin**

Replace `setup/src-tauri/src/lib.rs` with:

```rust
mod commands;
mod download;
mod release;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::fetch_release,
            commands::download_installer,
            commands::verify_installer,
            commands::launch_installer,
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Nyxa Setup");
}
```

- [ ] **Step 9: Run all tests**

```bash
npm test -- tests/setup-handoff.test.ts
cd setup/src-tauri
cargo test
cd ../..
npm --prefix setup run build
```

Expected: all commands pass.

- [ ] **Step 10: Commit**

```bash
git add setup/src-tauri setup/src/lib tests/setup-handoff.test.ts
git commit -m "feat: add secure setup download and installer handoff"
```

### Task 7: Build the animated liquid-glass setup experience

**Files:**
- Create: `setup/src/setup-machine.ts`
- Create: `setup/src/setup-machine.test.ts`
- Create: `setup/scripts/sync-assets.mjs`
- Modify: `setup/src/main.ts`
- Modify: `setup/src/styles.css`
- Modify: `setup/index.html`
- Modify: `setup/package.json`
- Modify: `setup/src-tauri/capabilities/default.json`

**Interfaces:**
- Consumes: Tauri commands `fetch_release`, `download_installer`, `verify_installer`, and `launch_installer`; `download-progress` events.
- Produces: setup state machine and rendered Welcome/Checking/Downloading/Verifying/Ready/Installing/Complete/Error stages.

- [ ] **Step 1: Write the failing state-machine test**

Create `setup/src/setup-machine.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { initialSetupState, reduceSetup, type SetupEvent } from './setup-machine';

describe('setup state machine', () => {
  it('moves through the happy path', () => {
    let state = reduceSetup(initialSetupState, { type: 'START' });
    const events: SetupEvent[] = [
      { type: 'DOWNLOAD' },
      { type: 'VERIFY' },
      { type: 'READY', version: '1.1.0' },
      { type: 'INSTALL' },
      { type: 'COMPLETE' },
    ];
    for (const event of events) {
      state = reduceSetup(state, event);
    }
    expect(state.stage).toBe('complete');
  });

  it('stores errors and supports retry', () => {
    const failed = reduceSetup(initialSetupState, { type: 'ERROR', message: 'Network failed.' });
    expect(failed.stage).toBe('error');
    expect(failed.message).toBe('Network failed.');
    expect(reduceSetup(failed, { type: 'RETRY' }).stage).toBe('checking');
  });

  it('does not advance from welcome without an explicit start', () => {
    expect(reduceSetup(initialSetupState, { type: 'DOWNLOAD' }).stage).toBe('welcome');
  });

  it('clamps real byte progress to the 0 through 1 range', () => {
    const downloading = reduceSetup(reduceSetup(initialSetupState, { type: 'START' }), { type: 'DOWNLOAD' });
    expect(reduceSetup(downloading, { type: 'PROGRESS', progress: 1.4 }).progress).toBe(1);
    expect(reduceSetup(downloading, { type: 'PROGRESS', progress: -0.2 }).progress).toBe(0);
  });

  it('returns to welcome when cancelled before installation', () => {
    const ready = reduceSetup(
      reduceSetup(reduceSetup(initialSetupState, { type: 'START' }), { type: 'DOWNLOAD' }),
      { type: 'CANCEL' },
    );
    expect(ready.stage).toBe('welcome');
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
npm --prefix setup test
```

Expected: FAIL because `setup/src/setup-machine.ts` does not exist.

- [ ] **Step 3: Implement the state machine**

Create `setup/src/setup-machine.ts`:

```ts
export type SetupStage =
  | 'welcome'
  | 'checking'
  | 'downloading'
  | 'verifying'
  | 'ready'
  | 'installing'
  | 'complete'
  | 'error';

export interface SetupState {
  stage: SetupStage;
  message: string;
  progress: number;
  version: string;
}

export type SetupEvent =
  | { type: 'START' }
  | { type: 'DOWNLOAD' }
  | { type: 'VERIFY' }
  | { type: 'READY'; version: string }
  | { type: 'INSTALL' }
  | { type: 'COMPLETE' }
  | { type: 'PROGRESS'; progress: number }
  | { type: 'ERROR'; message: string }
  | { type: 'RETRY' }
  | { type: 'CANCEL' };

export const initialSetupState: SetupState = {
  stage: 'welcome',
  message: 'A cleaner way to launch.',
  progress: 0,
  version: '',
};

export function reduceSetup(state: SetupState, event: SetupEvent): SetupState {
  switch (event.type) {
    case 'START':
      return state.stage === 'welcome' ? { ...state, stage: 'checking', message: 'Checking GitHub for the latest verified release…' } : state;
    case 'DOWNLOAD':
      return state.stage === 'checking' ? { ...state, stage: 'downloading', message: 'Downloading Nyxa…', progress: 0 } : state;
    case 'VERIFY':
      return state.stage === 'downloading' ? { ...state, stage: 'verifying', message: 'Verifying SHA-256 checksum…', progress: 1 } : state;
    case 'READY':
      return state.stage === 'verifying' ? { ...state, stage: 'ready', message: 'Verified and ready to install.', version: event.version, progress: 1 } : state;
    case 'INSTALL':
      return state.stage === 'ready' ? { ...state, stage: 'installing', message: 'Starting the Nyxa installer…' } : state;
    case 'COMPLETE':
      return state.stage === 'installing' ? { ...state, stage: 'complete', message: 'Nyxa is installed. You can close this window.' } : state;
    case 'PROGRESS':
      return state.stage === 'downloading' ? { ...state, progress: Math.max(0, Math.min(1, event.progress)) } : state;
    case 'ERROR':
      return { ...state, stage: 'error', message: event.message };
    case 'RETRY':
      return { ...initialSetupState, stage: 'checking', message: 'Checking GitHub for the latest verified release…' };
    case 'CANCEL':
      return { ...initialSetupState };
  }
}
```

- [ ] **Step 4: Build the setup DOM**

Replace `setup/index.html` with:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' asset: http://asset.local; style-src 'self' 'unsafe-inline'; connect-src ipc: http://ipc.local" />
    <title>Nyxa Setup</title>
  </head>
  <body>
    <div class="setup-shell">
      <div class="setup-titlebar" data-tauri-drag-region>
        <span>Nyxa Setup</span>
        <div class="setup-titlebar-actions">
          <button id="minimize" aria-label="Minimize setup">−</button>
          <button id="close" aria-label="Close setup">×</button>
        </div>
      </div>
      <main class="setup-card">
        <div class="setup-mark" aria-hidden="true">
          <img src="/assets/nyxa-mark.svg" alt="" />
          <span class="setup-mark-shine" />
        </div>
        <p class="setup-eyebrow">NYXA FOR WINDOWS</p>
        <h1 id="setup-title">A cleaner way to launch.</h1>
        <p id="setup-message" class="setup-message">Get the latest verified Nyxa release from GitHub.</p>
        <div id="setup-progress" class="setup-progress" hidden>
          <div class="setup-progress-ring">
            <svg viewBox="0 0 104 104" aria-hidden="true">
              <circle class="setup-progress-track" cx="52" cy="52" r="44" />
              <circle id="setup-progress-fill" class="setup-progress-fill" cx="52" cy="52" r="44" />
            </svg>
            <span id="setup-percent">0%</span>
          </div>
          <div class="setup-progress-meta"><span id="setup-version"></span><span>SHA-256 verified</span></div>
        </div>
        <div id="setup-actions" class="setup-actions">
          <button id="primary" class="setup-primary">Continue</button>
          <button id="secondary" class="setup-secondary" hidden>Cancel</button>
          <button id="release-link" class="setup-release-link" hidden>Open release page</button>
        </div>
        <p class="setup-footnote">Verified with SHA-256 · No account required</p>
      </main>
    </div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Wire Tauri commands and real progress**

Replace `setup/src/main.ts` with:

```ts
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import { openUrl } from '@tauri-apps/plugin-opener';
import { initialSetupState, reduceSetup, type SetupEvent } from './setup-machine';
import './styles.css';

interface ReleaseDto {
  version: string;
  installerName: string;
  installerUrl: string;
  checksumsUrl: string;
  releasePage: string;
}

interface DownloadResult {
  path: string;
  size: number;
  checksum: string;
  verified: boolean;
}

const title = document.querySelector<HTMLHeadingElement>('#setup-title')!;
const message = document.querySelector<HTMLParagraphElement>('#setup-message')!;
const progress = document.querySelector<HTMLDivElement>('#setup-progress')!;
const progressFill = document.querySelector<SVGCircleElement>('#setup-progress-fill')!;
const percent = document.querySelector<HTMLSpanElement>('#setup-percent')!;
const version = document.querySelector<HTMLSpanElement>('#setup-version')!;
const primary = document.querySelector<HTMLButtonElement>('#primary')!;
const secondary = document.querySelector<HTMLButtonElement>('#secondary')!;
const releaseLink = document.querySelector<HTMLButtonElement>('#release-link')!;
const circumference = 2 * Math.PI * 44;

let state = initialSetupState;
let release: ReleaseDto | null = null;
let download: DownloadResult | null = null;

function dispatch(event: SetupEvent) {
  state = reduceSetup(state, event);
  render();
}

function render() {
  title.textContent = state.stage === 'welcome' ? 'A cleaner way to launch.' : state.stage === 'complete' ? 'Nyxa is ready.' : 'Setting up Nyxa.';
  message.textContent = state.message;
  const showProgress = ['checking', 'downloading', 'verifying', 'ready', 'installing'].includes(state.stage);
  progress.hidden = !showProgress;
  progress.classList.toggle('is-indeterminate', state.stage === 'checking');
  const visibleProgress = state.stage === 'checking' ? 0.22 : state.progress;
  progressFill.style.strokeDashoffset = `${circumference * (1 - visibleProgress)}`;
  percent.textContent = state.stage === 'checking' ? '…' : `${Math.round(state.progress * 100)}%`;
  version.textContent = state.version ? `v${state.version}` : '';
  primary.disabled = ['checking', 'downloading', 'verifying', 'installing'].includes(state.stage);
  secondary.hidden = !['checking', 'downloading', 'verifying', 'ready', 'error'].includes(state.stage);
  releaseLink.hidden = !release;
  primary.textContent = state.stage === 'welcome' ? 'Continue' : state.stage === 'ready' ? 'Install Nyxa' : state.stage === 'error' ? 'Retry' : state.stage === 'complete' ? 'Close' : 'Please wait…';
}

async function start() {
  dispatch(state.stage === 'error' ? { type: 'RETRY' } : { type: 'START' });
  release = null;
  download = null;
  try {
    release = await invoke<ReleaseDto>('fetch_release');
    dispatch({ type: 'DOWNLOAD' });
    download = await invoke<DownloadResult>('download_installer', {
      installerUrl: release.installerUrl,
      checksumsUrl: release.checksumsUrl,
      installerName: release.installerName,
    });
    if (!download.verified) {
      throw new Error('The installer could not be verified.');
    }
    dispatch({ type: 'VERIFY' });
    const verified = await invoke<boolean>('verify_installer', {
      path: download.path,
      expected: download.checksum,
    });
    if (!verified) {
      throw new Error('The installer checksum did not match.');
    }
    dispatch({ type: 'READY', version: release.version });
  } catch (error) {
    dispatch({ type: 'ERROR', message: error instanceof Error ? error.message : 'Setup failed.' });
  }
}

primary.addEventListener('click', async () => {
  if (state.stage === 'welcome' || state.stage === 'error') {
    await start();
  } else if (state.stage === 'ready' && download) {
    dispatch({ type: 'INSTALL' });
    try {
      const exitCode = await invoke<number>('launch_installer', { path: download.path });
      if (exitCode !== 0) {
        throw new Error(`The installer exited with code ${exitCode}.`);
      }
      dispatch({ type: 'COMPLETE' });
    } catch (error) {
      dispatch({ type: 'ERROR', message: error instanceof Error ? error.message : 'The installer could not start.' });
    }
  } else if (state.stage === 'complete') {
    await getCurrentWindow().close();
  }
});

secondary.addEventListener('click', async () => {
  if (['checking', 'downloading', 'verifying'].includes(state.stage)) {
    await getCurrentWindow().close();
    return;
  }
  release = null;
  download = null;
  dispatch({ type: 'CANCEL' });
});

releaseLink.addEventListener('click', () => {
  if (!release) {
    return;
  }
  void openUrl(release.releasePage).catch(() => {
    if (state.stage !== 'installing') {
      dispatch({ type: 'ERROR', message: 'The release page could not be opened.' });
    }
  });
});

document.querySelector('#minimize')?.addEventListener('click', () => void getCurrentWindow().minimize());
document.querySelector('#close')?.addEventListener('click', () => void getCurrentWindow().close());

void listen<{ downloaded: number; total: number }>('download-progress', (event) => {
  const total = event.payload.total || 1;
  dispatch({ type: 'PROGRESS', progress: event.payload.downloaded / total });
});

render();
```

- [ ] **Step 6: Add the setup glass styling**

Replace `setup/src/styles.css` with:

```css
:root {
  font-family: "Segoe UI Variable", "Segoe UI", sans-serif;
  color: #f5f5f5;
  background: transparent;
  color-scheme: dark;
}

* { box-sizing: border-box; }
html, body, #root { width: 100%; height: 100%; margin: 0; }
body { overflow: hidden; user-select: none; }
button { font: inherit; }

.setup-shell {
  position: relative;
  display: grid;
  grid-template-rows: 42px 1fr;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    linear-gradient(180deg, rgba(10, 10, 11, .36), rgba(10, 10, 11, .82)),
    url("/assets/yosemite-night.jpg") center / cover;
}

.setup-shell::after {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 70% 20%, rgba(245,245,245,.12), transparent 38%);
  content: "";
  pointer-events: none;
}

.setup-titlebar {
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px 0 18px;
  color: #a1a1aa;
  font-size: 11px;
  letter-spacing: .02em;
}

.setup-titlebar-actions { display: flex; gap: 4px; }
.setup-titlebar button {
  width: 30px;
  height: 28px;
  border: 0;
  border-radius: 8px;
  color: #a1a1aa;
  background: transparent;
  cursor: pointer;
}
.setup-titlebar button:hover { color: #f5f5f5; background: rgba(245,245,245,.08); }

.setup-card {
  position: relative;
  z-index: 1;
  align-self: center;
  justify-self: center;
  width: 380px;
  padding: 38px 34px 28px;
  border: 1px solid rgba(245,245,245,.16);
  border-radius: 30px;
  background:
    linear-gradient(135deg, rgba(245,245,245,.08), transparent 34%),
    rgba(12,12,14,.72);
  box-shadow:
    inset 0 1px 0 rgba(245,245,245,.12),
    0 30px 100px rgba(0,0,0,.5);
  text-align: center;
  backdrop-filter: blur(30px) saturate(120%);
  -webkit-backdrop-filter: blur(30px) saturate(120%);
  animation: card-in 700ms cubic-bezier(.22,1,.36,1) both;
}

.setup-mark {
  position: relative;
  width: 82px;
  height: 82px;
  margin: 0 auto 24px;
  overflow: hidden;
  border-radius: 22px;
  box-shadow: 0 18px 44px rgba(0,0,0,.34);
  animation: mark-float 5s ease-in-out infinite;
}
.setup-mark img { display: block; width: 100%; height: 100%; }
.setup-mark-shine {
  position: absolute;
  inset: -30%;
  background: linear-gradient(110deg, transparent 35%, rgba(245,245,245,.22) 48%, transparent 62%);
  transform: translateX(-70%);
  animation: shine 4.8s ease-in-out infinite;
}

.setup-eyebrow { margin: 0 0 12px; color: #6b6b70; font-size: 10px; font-weight: 600; letter-spacing: .18em; }
.setup-card h1 { margin: 0; font-size: 29px; font-weight: 650; letter-spacing: -.04em; line-height: 1.12; }
.setup-message { min-height: 44px; margin: 14px 0 24px; color: #a1a1aa; font-size: 13px; line-height: 1.55; }

.setup-progress { margin: 4px 0 24px; }
.setup-progress-ring { position: relative; width: 104px; height: 104px; margin: 0 auto 12px; }
.setup-progress-ring svg { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
.setup-progress-track, .setup-progress-fill { fill: none; stroke-width: 5; }
.setup-progress-track { stroke: rgba(245,245,245,.09); }
.setup-progress-fill { stroke: #f5f5f5; stroke-linecap: round; stroke-dasharray: 276.46; stroke-dashoffset: 276.46; transition: stroke-dashoffset 220ms ease; }
.setup-progress-ring > span { position: absolute; inset: 0; display: grid; place-items: center; color: #f5f5f5; font-size: 12px; font-weight: 600; }
.setup-progress.is-indeterminate .setup-progress-fill { animation: ring-spin 1.4s linear infinite; }
.setup-progress-meta { display: flex; justify-content: center; gap: 12px; color: #6b6b70; font-size: 10px; }

.setup-actions { display: grid; gap: 9px; }
.setup-primary, .setup-secondary { height: 44px; border-radius: 13px; cursor: pointer; }
.setup-primary { border: 1px solid rgba(255,255,255,.34); color: #0a0a0b; background: #f5f5f5; font-weight: 650; box-shadow: inset 0 1px 0 #fff, 0 12px 30px rgba(0,0,0,.28); }
.setup-primary:hover:not(:disabled) { transform: translateY(-1px); }
.setup-primary:disabled { cursor: default; opacity: .55; }
.setup-secondary { border: 1px solid rgba(245,245,245,.1); color: #a1a1aa; background: transparent; }
.setup-release-link { height: 30px; border: 0; color: #a1a1aa; background: transparent; font-size: 11px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.setup-release-link:hover { color: #f5f5f5; }
.setup-footnote { margin: 20px 0 0; color: #6b6b70; font-size: 10px; }

@keyframes card-in { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes mark-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes shine { 0%,55% { transform: translateX(-70%); } 85%,100% { transform: translateX(70%); } }
@keyframes ring-spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .setup-card, .setup-mark, .setup-mark-shine, .setup-progress.is-indeterminate .setup-progress-fill { animation: none; }
  .setup-progress-fill { transition: none; }
}
```

- [ ] **Step 7: Automate setup asset synchronization**

Create `setup/scripts/sync-assets.mjs`:

```js
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const destination = path.join(root, 'setup', 'public', 'assets');
await mkdir(destination, { recursive: true });
for (const file of ['nyxa-mark.svg', 'yosemite-night.jpg']) {
  await copyFile(path.join(root, 'public', 'assets', file), path.join(destination, file));
}
```

The setup package scripts added in Task 5 run this before `dev` and `build`, so generated copies cannot drift from the main app. Append `setup/public/assets` to `.gitignore` in Task 8.

- [ ] **Step 8: Run tests and build the setup app**

```bash
npm --prefix setup test
npm --prefix setup run build
npm --prefix setup run tauri build
```

Expected: tests pass, Vite builds, and Tauri produces `setup/src-tauri/target/release/bundle/nsis/Nyxa Setup_1.1.0_x64-setup.exe`.

- [ ] **Step 9: Runtime verification**

Launch the Tauri setup in development mode. Verify the Continue button checks GitHub, the circular progress indicator reflects real download bytes, checksum failure shows an error, Retry works, Open release page opens the GitHub page, Cancel exits active work or returns to Welcome, the verified installer handoff uses `/S`, and reduced-motion mode disables decorative animation. Verify layout at 100% and 200% Windows scaling. If no public release exists yet, verify against a local fixture server through a test-only Rust unit test and defer live endpoint verification to Task 9.

- [ ] **Step 10: Commit**

```bash
git add setup
git commit -m "feat: build animated liquid glass online setup"
```

### Task 8: Add CI, release automation, and user documentation

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/release.yml`
- Create: `README.md`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: npm scripts, Rust tests, Tauri build output, electron-builder output, and `scripts/generate-checksums.mjs`.
- Produces: a public repository README and draft GitHub Releases containing `Nyxa-Online-Setup.exe`, `Nyxa-Setup-<version>.exe`, and `SHA256SUMS.txt`.

- [ ] **Step 1: Create the CI workflow**

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

jobs:
  windows:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 26
          cache: npm
      - uses: dtolnay/rust-toolchain@stable
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: npm run package:win
      - run: npm ci --prefix setup
      - run: npm --prefix setup test
      - run: npm --prefix setup run tauri build
```

- [ ] **Step 2: Create the release workflow**

Create `.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    tags:
      - "v*"
  workflow_dispatch:
    inputs:
      tag:
        description: "Existing version tag to build"
        required: true

permissions:
  contents: write

jobs:
  release:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 26
          cache: npm
      - uses: dtolnay/rust-toolchain@stable
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run package:win
      - run: npm ci --prefix setup
      - run: npm --prefix setup test
      - run: npm --prefix setup run tauri build
      - name: Stage release assets
        shell: bash
        run: |
          cp "setup/src-tauri/target/release/bundle/nsis/"*-setup.exe release/Nyxa-Online-Setup.exe
          npm run checksums
      - name: Create draft release
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          RELEASE_TAG: ${{ inputs.tag || github.ref_name }}
        run: |
          gh release create "$RELEASE_TAG" release/* --draft --title "Nyxa $RELEASE_TAG" --notes "Nyxa $RELEASE_TAG — liquid glass refresh, Windows installer, and verified online setup."
```

- [ ] **Step 3: Write the README**

Create `README.md` with these sections and exact command blocks:

- Title and banner image: `![Nyxa](public/assets/nyxa-github-banner.png)`
- “Download”: link to `https://github.com/z1xz277/nyxa-launcher/releases/latest`, instruct users to download `Nyxa-Online-Setup.exe`, and explain that it downloads and verifies the full installer.
- “SmartScreen”: Windows may show “Windows protected your PC” because the app is not code-signed; choose More info → Run anyway only if the download came from this repository.
- “What Nyxa does”: launches a user-selected executable with saved CLI arguments and working directory.
- “What Nyxa never does”: no DLL injection, memory editing, anti-cheat bypass, process tampering, priority changes, closing apps, or deleting files.
- “Development”:

```bash
npm ci
npm run dev
```

- “Build Windows installer”:

```bash
npm run package:win
npm run checksums
```

- “Setup app”:

```bash
npm ci --prefix setup
npm --prefix setup run tauri dev
```

- “Verification”: SHA-256 checksums are published as `SHA256SUMS.txt`.
- “Credits”: Unsplash background source link from the existing app.

- [ ] **Step 4: Validate workflows and documentation**

Run:

```bash
git diff --check
npm run typecheck
npm test
npm run package:win
npm ci --prefix setup
npm --prefix setup test
npm --prefix setup run tauri build
```

Review both workflow files for Windows shell correctness, quoted paths, tag handling, and asset names. Confirm the README download filename exactly matches the release contract.

- [ ] **Step 5: Commit**

```bash
git add .github README.md .gitignore
git commit -m "ci: automate Nyxa builds and GitHub releases"
```

### Task 9: Verify the complete release and publish the repository

**Files:**
- Modify: `README.md` only if verification finds inaccurate instructions.
- Modify: release workflows only if a real pipeline defect is found.
- Create: Git tag `v1.1.0`.
- Create: public GitHub repository `z1xz277/nyxa-launcher`.
- Create: GitHub Release `v1.1.0`.

**Interfaces:**
- Consumes: all prior tasks, local Git history, GitHub CLI authentication, and release assets.
- Produces: a public repository and verified release accessible to new users.

- [ ] **Step 1: Run the complete local verification gate**

```bash
npm run typecheck
npm test
npm run build
npm run package:win
npm run checksums
npm ci --prefix setup
npm --prefix setup test
npm --prefix setup run tauri build
```

Expected: every command passes and all release assets exist.

- [ ] **Step 2: Verify release checksums**

```bash
powershell.exe -NoProfile -Command "Get-Content release/SHA256SUMS.txt | ForEach-Object { \$parts = \$_ -split '  ',2; \$actual = (Get-FileHash (Join-Path 'release' \$parts[1]) -Algorithm SHA256).Hash.ToLower(); if (\$actual -ne \$parts[0]) { throw \"Checksum mismatch: \$(\$parts[1])\" } }; Write-Output 'All checksums match.'"
```

Expected: `All checksums match.`

- [ ] **Step 3: Smoke-test the packaged Nyxa app**

Launch `release/win-unpacked/Nyxa.exe --remote-debugging-port=9222`. Verify the redesigned home screen, settings modal, 900×600 layout, persistence, safe launch success, and safe launch error path. Confirm the process uses the packaged assets rather than Vite.

- [ ] **Step 4: Smoke-test the full installer in an isolated per-user location**

Run the NSIS installer silently with a temporary directory:

```bash
"release/Nyxa-Setup-1.1.0.exe" /S /D=C:\Users\User\AppData\Local\Temp\NyxaInstallTest
```

If the installer does not honor `/D`, install normally to the default per-user location, launch Nyxa, verify it starts, then uninstall through Windows Settings. Do not delete user data or unrelated files.

- [ ] **Step 5: Create and push the public repository**

```bash
gh repo create z1xz277/nyxa-launcher --public --source . --remote origin --push
git status --short
git log --oneline -5
```

Expected: `main` is pushed and the working tree is clean.

- [ ] **Step 6: Tag and trigger the release workflow**

```bash
git tag v1.1.0
git push origin v1.1.0
gh run list --repo z1xz277/nyxa-launcher --limit 5
```

Wait for the Release workflow to finish. Inspect the draft release and confirm it contains exactly:

- `Nyxa-Online-Setup.exe`
- `Nyxa-Setup-1.1.0.exe`
- `SHA256SUMS.txt`

- [ ] **Step 7: Download and verify CI-produced assets**

```bash
gh release download v1.1.0 --repo z1xz277/nyxa-launcher --dir release-ci --clobber
powershell.exe -NoProfile -Command "Get-Content release-ci/SHA256SUMS.txt | ForEach-Object { \$parts = \$_ -split '  ',2; \$actual = (Get-FileHash (Join-Path 'release-ci' \$parts[1]) -Algorithm SHA256).Hash.ToLower(); if (\$actual -ne \$parts[0]) { throw \"Checksum mismatch: \$(\$parts[1])\" } }; Write-Output 'CI release checksums match.'"
```

Expected: `CI release checksums match.`

- [ ] **Step 8: Publish and test the live online setup**

```bash
gh release edit v1.1.0 --repo z1xz277/nyxa-launcher --draft=false
```

Launch the downloaded `release-ci/Nyxa-Online-Setup.exe`. Confirm it queries `/releases/latest`, downloads `Nyxa-Setup-1.1.0.exe`, verifies the checksum, shows Ready, and hands off to the installer. Confirm the setup window animation is smooth and reduced-motion behavior works.

- [ ] **Step 9: Final repository verification**

Open `https://github.com/z1xz277/nyxa-launcher` and confirm the README, banner, latest release, stable setup filename, checksums, and SmartScreen note are visible. Run `git status` and confirm no build artifacts or secrets were committed.

- [ ] **Step 10: Stage the verified release in Downloads**

Copy the verified `Nyxa-Online-Setup.exe`, `Nyxa-Setup-1.1.0.exe`, and `SHA256SUMS.txt` into `C:\Users\User\Downloads\Nyxa`. Remove only older Nyxa release copies from that folder after the new files and checksums are verified. Do not remove source, dependencies, user data, credentials, unrelated files, or the installed app.

- [ ] **Step 11: Report completion**

Report the repository URL, release URL, asset names, verification results, Downloads location, and the expected unsigned-app SmartScreen warning. Do not claim code signing or automatic updates.
