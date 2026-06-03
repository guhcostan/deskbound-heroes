# Deskbound Heroes — Roadmap

Open-source macOS desktop companion idle RPG inspired by the *taskbar RPG* format. This is **not** affiliated with [TBH: Task Bar Hero](https://store.steampowered.com/app/3678970/TBH_Task_Bar_Hero/), Nugem Studio, or Tesseract Studio. All code, names, and assets in this repository are original.

**Support:** [Ko-fi — guhcostan](https://ko-fi.com/guhcostan)

---

## Vision

A complete, playable idle RPG that lives on the Mac desktop: a compact battle strip while you work, and a full manager UI on click — similar in *feel* to Task Bar Hero, without commercial lock-in or Steam dependencies.

---

## Current state (v1.0.0)

| Area | Status |
|------|--------|
| Core loop (combat, loot, XP, zones) | Done |
| Mini + manager UI modes | Done |
| Tauri macOS shell (resize, pin, no decorations) | Done |
| Sprite strips (6 heroes + monsters) | Done |
| Atlases (GUI, items, environment, VFX, characters) | Integrated |
| Save + offline progress + JSON export/import | Done |
| Unit tests + E2E playtest flow | Done |
| Skill tree, formation, sigils, pets, typed chests | Done |
| 3 acts × 14 zones, 5 difficulties | Done |
| GUI 9-slice, portal map, VFX atlas combat FX | Done |
| Reduced motion + UI scale | Done |
| Unsigned macOS CI build | Done |

---

## Phase 1 — Playable polish (v0.2) ✓

- [x] Wire hero portraits and picker to sprite sheets
- [x] Item icons from `deskbound-item-icons.png` in inventory and equipment
- [x] Environment atlas as battle-strip background in Phaser
- [x] GUI kit 9-slice on panels, dock tabs, slots
- [x] Click inventory row to equip on selected hero
- [x] Atlas region manifests + `npm run assets:validate`
- [x] Portal map visual from reference art
- [x] VFX atlas sprites with procedural fallback
- [x] macOS window position persist/restore
- [x] `docs/BUILD_MACOS.md` + CI unsigned build

---

## Phase 2 — TBH-style depth (v0.3 → v0.5) ✓

- [x] 6 hero classes + per-hero skill nodes (Status panel)
- [x] Formation tab (party order on battle strip)
- [x] 42 stages (3 acts × 14 zones), 5 difficulties
- [x] Typed chest drop tables
- [x] Sigil meta tree (~11 nodes, expandable)
- [x] 3 pets via kill counters
- [x] Forge melt / transmute

---

## Phase 3 — macOS companion (v0.6+) ✓

- [x] Window position persist across mini/manager
- [x] `prefers-reduced-motion` + Motion toggle
- [x] `--ui-scale` preset (90% / 100% / 110%)
- [x] JSON export/import save
- [ ] Menubar tray (requires bundled tray icons — see `docs/BUILD_MACOS.md`)

---

## Phase 4 — Content & community (v1.0) ✓

- [x] Boss encounters per zone (chefe button)
- [x] Local achievements list
- [x] [CONTRIBUTING.md](../CONTRIBUTING.md) for original assets
- [x] Homebrew formula stub (`homebrew/deskbound-heroes.rb`)
- [ ] Apple-notarized signed release (documented; unsigned builds in CI)

---

## Explicit non-goals

- Steam Market, trading, or premium currency
- Copying TBH sprites, UI layouts, names, or data files
- Ads or pay-to-win mechanics

---

## How to help

See [CONTRIBUTING.md](../CONTRIBUTING.md). High-impact areas: atlas slicing, animation timing, combat readability, balance, macOS packaging, tray icons.
