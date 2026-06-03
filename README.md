# Deskbound Heroes

**A free, open-source idle RPG for macOS — your party fights on a tiny battle strip while you work. Click to open the manager, upgrade gear, and push through acts.**

Inspired by the *desktop taskbar RPG* format popularized by commercial titles like [TBH: Task Bar Hero](https://store.steampowered.com/app/3678970/TBH_Task_Bar_Hero/). **Not affiliated** with that game, Nugem Studio, Tesseract Studio, Valve, or Steam. All code, names, systems, and art in this repo are original.

<p align="center">
  <img src="docs/screenshots/mini-mode.png" alt="Deskbound Heroes mini mode — battle strip with pixel heroes" width="800" />
</p>

<p align="center">
  <img src="docs/screenshots/manager-mode.png" alt="Deskbound Heroes manager mode — hero, portal, and inventory panels" width="800" />
</p>

<p align="center">
  <a href="docs/ROADMAP.md"><strong>Roadmap</strong></a>
  ·
  <a href="docs/ASSETS.md"><strong>Assets</strong></a>
  ·
  <a href="docs/ASSET_USAGE.md"><strong>Asset usage</strong></a>
  ·
  <a href="docs/GAME_UI.md"><strong>Game UI</strong></a>
  ·
  <a href="CONTRIBUTING.md"><strong>Contributing</strong></a>
  ·
  <a href="https://ko-fi.com/guhcostan"><strong>Support on Ko-fi</strong></a>
</p>

---

## Why this project?

- **Stays on your desktop** — compact window near the bottom of the screen (Tauri on macOS).
- **Idle combat you can see** — animated pixel heroes, projectiles, skills, loot, and chest progress.
- **Full RPG loop** — equipment, inventory, forge actions, portal stages, sigils, offline progress.
- **100% free** — no ads, no premium currency, no pay-to-win. Optional tips via [Ko-fi](https://ko-fi.com/guhcostan).

---

## Quick start

### Browser (fastest)

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:1420** — click the battle strip or **Menu** to expand the manager.

### macOS app (Tauri)

Install [Rust](https://rustup.rs/), then:

```bash
npm install
npm run tauri:dev
```

Build a release `.app`:

```bash
npm run tauri:build
```

---

## How to play

| Mode | What you do |
|------|-------------|
| **Mini** | Watch auto-battle; read gold, zone, and chest % on the rail. |
| **Manager** | Open **Hero** (gear & inventory), **Portal** (acts/zones/boss), **Sigils** (upgrades), **Status**, **Log**. |
| **Actions** | Equip items (click a row or **Equipar melhores**), melt/transmute junk, challenge bosses, pin window (Tauri). |

Progress is saved to `localStorage` every few seconds.

---

## Tech stack

| Layer | Stack |
|-------|--------|
| UI | Vite + TypeScript |
| Battle strip | Phaser 4 (pixel sprites + environment atlas) |
| Simulation | Pure `src/sim/` (tested with Vitest) |
| macOS shell | Tauri 2 |

---

## Assets

Original pixel art lives under `public/assets/`:

- **Sprites** — `public/assets/sprites/` (heroes & monsters, 96×96 strips)
- **Atlases** — GUI, items, environment, VFX, characters in `public/assets/atlases/`
- **References** — art direction & animation sheets in `public/assets/generated/`

Regenerate sprite strips from the animation reference:

```bash
npm run assets:cut
```

See [docs/ASSETS.md](docs/ASSETS.md) for the full pipeline.

---

## Development

```bash
npm run test          # simulation unit tests
npm run test:e2e      # UI flow + screenshots (dev server must be running)
npm run build         # production web build
```

---

## Roadmap

Phased plan toward a complete Mac companion RPG: [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Contributing

Contributions welcome — especially sprite integration, UI polish, balance, and macOS packaging. Please keep assets and code **original**. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## License

MIT — see [LICENSE](LICENSE).

Game content and generated assets in this repository are original project-owned material unless otherwise noted in [docs/ASSETS.md](docs/ASSETS.md).
