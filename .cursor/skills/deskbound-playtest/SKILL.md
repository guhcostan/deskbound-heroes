---
name: deskbound-playtest
description: >-
  Run Deskbound Heroes browser playtests with Playwright, capture screenshots,
  and check UI against docs/PLAYTEST_REPORT.md. Use for smoke tests, HUD review,
  or before shipping UI/asset changes.
---

# Deskbound Heroes playtest

## Quick run

1. Playwright starts the dev server automatically (`playwright.config.js` `webServer`).
2. Run `npm run test:playtest` (full flow + screenshots) or `npm run test:e2e` (companion + visual snapshots).
3. Review captures under `docs/screenshots/playtest/` and `docs/screenshots/`.
4. Cross-check issues against `docs/PLAYTEST_REPORT.md`.

## Visual regression

- Snapshot tests: `tests/visual-snapshots.e2e.js`
- Update baselines: `npx playwright test tests/visual-snapshots.e2e.js --update-snapshots`
- Wait for `#game-canvas[data-ready="true"]` before asserting canvas/strip screenshots.

## Manual dev loop

```bash
npm run dev
# open http://127.0.0.1:1420/
```

For Tauri desktop behavior (tray, always-on-top mini, bottom anchor): `npm run tauri:dev`.

## What to verify

- Mini (720×180): strip readable, HUD chips (gold, zone, chest), Phaser animating.
- Manager (1280×760): `#game-strip` stays at bottom; windows toggle without covering combat.
- Portal / Hero / Sigils: buttons change state; no console errors.
- `reduced-motion` disables heavy animation when toggled in Ajustes.

## Report failures

Log layout issues with viewport size and `#game-strip` bounding box `y`. Attach screenshots from the playtest folder.
