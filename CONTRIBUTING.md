# Contributing

Thanks for helping with Deskbound Heroes.

## Principles

- Keep the game free and open source.
- Do not add ads, paid DLC, premium currency, real-money market systems, or pay-to-win mechanics.
- Use original code and original assets only.
- Do not import assets, screenshots, UI panels, names, logos, or character designs from commercial games.

## Local Setup

```bash
npm install
npm run dev
```

Before opening a pull request:

```bash
npm run test
npm run build
```

## Asset Contributions

Pixel-art assets should be readable at tiny scale and should include normalized frame sizes, consistent baseline, and clear animation states. Prefer transparent PNG sprite sheets or atlases with a small manifest describing frame names and dimensions.

Run `npm run assets:cut` after atlas changes. **TexturePacker** (or similar) is optional for authoring atlases; this repo’s `scripts/cut-*.mjs` tools produce the shipped slices and strips.

See [docs/ASSET_USAGE.md](docs/ASSET_USAGE.md) and `.cursor/rules/` for architecture constraints.

## Testing & debugging

```bash
npm run test:ci        # validate assets, unit tests, production build
npm run test:e2e       # companion + visual snapshot tests
npm run test:playtest  # full UI flow + screenshots
```

Debugging tools: [docs/DEBUGGING.md](docs/DEBUGGING.md) (Spector.js, Playwright MCP, snapshot updates).

Project playtest skill for agents: `.cursor/skills/deskbound-playtest/SKILL.md`.

## macOS companion (future)

A true fullscreen-edge overlay (above other apps in fullscreen spaces) may use **tauri-nspanel** later; current builds use a standard Tauri window with bottom anchoring and always-on-top in mini mode.
