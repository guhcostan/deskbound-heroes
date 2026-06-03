# Debugging Deskbound Heroes

## WebGL / canvas

Use [Spector.js](https://spector.babylonjs.com/) in Chromium to capture WebGL frames from the Phaser canvas: install the extension, record a capture while combat runs, inspect draw calls and textures.

## Interactive browser exploration

[Playwright MCP](https://github.com/microsoft/playwright-mcp) (`@playwright/mcp`) lets agents drive the app in a real browser. Install per their README, point at `http://127.0.0.1:1420/` while `npm run dev` is running.

## Visual regression

```bash
npx playwright test tests/visual-snapshots.e2e.js --update-snapshots
npm run test:e2e
```

Snapshots use `maxDiffPixelRatio: 0.03` in `playwright.config.js` for pixel-art tolerance.

## E2E readiness

Phaser sets `data-ready="true"` on `#game-canvas` after the first battle background draw. Tests should wait for `[data-ready="true"]` instead of only `canvas`.

## Desktop (Tauri)

- Mini mode: window anchored to bottom of work area, `alwaysOnTop` enabled.
- System tray: Show / Hide / Quit (Rust `TrayIconBuilder` in `src-tauri/src/lib.rs`).
- Future: macOS fullscreen overlay via `tauri-nspanel` (not integrated yet).
