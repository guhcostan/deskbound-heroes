# Deskbound Heroes

**A free, open-source macOS idle RPG that lives in a compact strip at the bottom of your screen. Your pixel heroes fight automatically while you work — click to open the full manager, equip gear, level up, and push through acts.**

Inspired by the *desktop taskbar RPG* format popularized by commercial titles like [TBH: Task Bar Hero](https://store.steampowered.com/app/3678970/TBH_Task_Bar_Hero/). **Not affiliated** with that game, Nugem Studio, Tesseract Studio, Valve, or Steam. All code, names, systems, and art in this repo are original.

<p align="center">
  <img src="docs/screenshots/mini-mode.png" alt="Deskbound Heroes — compact battle strip" width="800" />
</p>

<p align="center">
  <img src="docs/screenshots/portal-actions.png" alt="Deskbound Heroes — hero manager with equipped items" width="800" />
</p>

<p align="center">
  <img src="docs/screenshots/manager-mode.png" alt="Deskbound Heroes — full manager with status, hero, and portal panels" width="800" />
</p>

<p align="center">
  <a href="docs/ROADMAP.md"><strong>Roadmap</strong></a>
  ·
  <a href="docs/ASSETS.md"><strong>Assets</strong></a>
  ·
  <a href="CONTRIBUTING.md"><strong>Contributing</strong></a>
  ·
  <a href="https://ko-fi.com/guhcostan"><strong>☕ Support on Ko-fi</strong></a>
</p>

---

## Features

- **Compact battle strip** — animated pixel heroes fight monsters in a thin window at the bottom of your screen
- **Full RPG manager** — click to expand: Hero panel, Portal map, Sigils tree, Status, and Combat Log
- **3 hero classes** — Guardian (tank), Sharpshot (ranged DPS), Oracle (healer)
- **Equipment system** — 6 item slots per hero, 8 rarity tiers (Common → Cosmic)
- **Auto-battle with strategy** — unlock party slots, equip best gear, challenge bosses
- **Portal progression** — 3 acts × 6 zones, Normal and Heroic difficulty
- **Sigils meta-tree** — spend gold to unlock party slots, auto-chest, offline cap upgrades
- **Forge actions** — melt common items for gold, transmute 9 of a tier into the next
- **Offline progress** — game simulates while you're away, capped at your offline upgrade level
- **Saves automatically** — localStorage, no account required
- **100% free** — no ads, no premium currency, no pay-to-win

---

## Quick Start

### Browser (fastest)

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:1420** — the battle strip appears immediately. Click the strip or **Menu** to open the manager.

### macOS App (Tauri)

Install [Rust](https://rustup.rs/), then:

```bash
npm install
npm run tauri:dev
```

Build a signed `.app`:

```bash
npm run tauri:build
```

---

## How to Play

| Mode | What you do |
|------|-------------|
| **Mini** | Watch the battle strip — heroes auto-fight monsters, gold and XP accumulate. |
| **Manager** | Open **Hero** to equip gear, **Portal** to change zone/difficulty, **Sigils** to spend gold on upgrades, **Log** to see combat events. |
| **Hero panel** | Click a hero tab to inspect stats. Click an inventory item or **Equip Best** to auto-equip. |
| **Forge** | In Sigils: **Melt** common/uncommon/rare items for gold. **Transmute** 9 items of one rarity into the next tier. |
| **Portal** | Navigate acts (1–3) and zones (1–6). Defeat enough enemies to advance. Challenge the boss to skip to the next zone. |
| **Sigils** | Buy party slot unlocks (Atiradora, Oracle), auto-chest speed-up, and longer offline caps. |

---

## Tech Stack

| Layer | Stack |
|-------|-------|
| UI shell | Vite + TypeScript |
| Battle strip | Phaser 4 (pixel sprites + environment atlas) |
| Game simulation | Pure `src/sim/` (fully unit-tested with Vitest) |
| macOS shell | Tauri 2 (frameless window, always-on-top, resize) |

---

## Project Structure

```
src/
  main.ts              UI shell, event bindings, render loop
  style.css            All UI styles — dark pixel-art theme
  game/
    TinyRpgScene.ts    Phaser scene: sprites, animations, projectiles, VFX
  sim/
    types.ts           Core types — GameState, Hero, Item, CombatEvent
    engine.ts          Tick loop, combat, loot, progression, sigil upgrades
    content.ts         Hero/monster definitions, rarity tables, item names
    storage.ts         Save / load via localStorage
    rng.ts             Seeded RNG for reproducible drops
  assets/
    catalog.ts         Asset paths, sprite grid helpers

public/assets/
  sprites/             Hero + monster 96×96 animation strips
  atlases/             GUI kit, item icons, environment, VFX, characters
  generated/           Art direction reference and portal map
```

---

## Development

```bash
npm run test          # simulation unit tests (Vitest)
npm run test:e2e      # UI playtest flow (Playwright)
npm run build         # production web build
npm run assets:cut    # regen sprite strips from animation reference
```

---

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for the full plan. Short version:

**Phase 1 (v0.2) — Visual polish**
- 9-slice GUI kit panels
- VFX atlas for projectiles and hit effects
- Portal map visual
- macOS window default position + signed build

**Phase 2 (v0.3–0.5) — Depth**
- 6 hero classes with passive skill trees
- 40 stages across 4 difficulties
- Typed chest drops per stage
- Pet system, affix crafting

**Phase 3+ (v0.6+)**
- macOS companion features (multi-monitor, menubar stats)
- Achievement system
- Homebrew cask / GitHub Releases

---

## Assets

Original pixel art lives in `public/assets/`:

- **Sprites** — `sprites/` (heroes & monsters, 96×96 animation strips)
- **Atlases** — `atlases/` (GUI kit, items, environment, VFX, characters)
- **References** — `generated/` (art direction & animation sheets)

See [docs/ASSETS.md](docs/ASSETS.md) for the full pipeline and regeneration instructions.

---

## Contributing

Contributions welcome — especially sprite integration, UI polish, combat balance, and macOS packaging. All assets must be original (no extracted or ripped content from commercial games). See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Support

If you enjoy the game or want to help keep it going:

<p align="center">
  <a href="https://ko-fi.com/guhcostan">
    <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support on Ko-fi" />
  </a>
</p>

---

## License

MIT — see [LICENSE](LICENSE).

All game content and generated assets in this repository are original project-owned material unless otherwise noted in [docs/ASSETS.md](docs/ASSETS.md).
