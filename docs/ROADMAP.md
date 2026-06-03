# Deskbound Heroes — Roadmap

Open-source macOS desktop companion idle RPG inspired by the *taskbar RPG* format. This is **not** affiliated with [TBH: Task Bar Hero](https://store.steampowered.com/app/3678970/TBH_Task_Bar_Hero/), Nugem Studio, or Tesseract Studio. All code, names, and assets in this repository are original.

**Support:** [Ko-fi — guhcostan](https://ko-fi.com/guhcostan)

---

## Vision

A complete, playable idle RPG that lives on the Mac desktop: a compact battle strip while you work, and a full manager UI on click — similar in *feel* to Task Bar Hero, without commercial lock-in or Steam dependencies.

---

## Current state (v0.1.x)

| Area | Status |
|------|--------|
| Core loop (combat, loot, XP, zones) | Done |
| Mini + manager UI modes | Done |
| Tauri macOS shell (resize, pin, no decorations) | Done |
| Sprite strips (heroes + monsters) | Done |
| Atlases (GUI, items, environment, VFX, characters) | Generated — partial integration |
| Save + offline progress cap | Done |
| Unit tests (`src/sim`) | Done |
| E2E playtest flow | Done |

---

## Phase 1 — Playable polish (now → v0.2)

**Goal:** Beautiful sprites visible everywhere; every UI action works reliably.

- [x] Wire hero portraits and picker to sprite sheets
- [x] Item icons from `deskbound-item-icons.png` in inventory and equipment
- [x] Environment atlas as battle-strip background in Phaser
- [x] GUI kit texture on manager panels
- [x] Click inventory row to equip on selected hero
- [ ] Slice GUI kit into discrete 9-slice panels (frames, tabs, buttons)
- [ ] Portal map visual from `deskbound-heroes-portal-map-reference.png`
- [ ] VFX atlas for projectiles and hits (replace procedural FX where possible)
- [ ] macOS: default window position near bottom of screen (Tauri)
- [ ] Signed `.app` build instructions in CI

---

## Phase 2 — TBH-style depth (v0.3 → v0.5)

**Goal:** Feature parity with the *core* companion RPG loop (not 5k items or Steam market).

| System | Reference (fan wiki) | Deskbound target |
|--------|----------------------|------------------|
| Heroes | 6 classes + skill trees | 3 → 6 classes; passive tree per hero (3 tiers) |
| Formation | Party slots on battle strip | 3 slots + UI tab |
| Stages | 120 stages, 4 difficulties | 40 stages, 4 difficulties |
| Chests | 41 typed chests + drop tables | 5–8 chest types tied to stage |
| Runes / Sigils | 197-node tree | 25–40 node meta tree |
| Pets | Kill 5k → passive bonus | 3 farmable pets |
| Materials | Decoration / engraving / inscription | 2-slot affix crafting on gear |

Data balance can follow patterns from [TaskBar Hero Wiki](https://taskbarherowiki.com/) without copying proprietary numbers verbatim.

---

## Phase 3 — macOS companion (v0.6+)

- Dock-adjacent / multi-monitor placement presets
- Reduced-motion and UI scale accessibility
- Optional menubar quick stats
- iCloud or plain JSON export/import (no account required)

---

## Phase 4 — Content & community (v1.0)

- Boss families per act with unique drops
- Achievement list (local)
- Contributor guide for **original** pixel assets only
- Homebrew cask formula or GitHub Releases with signed macOS build

---

## Explicit non-goals

- Steam Market, trading, or premium currency
- Copying TBH sprites, UI layouts, names, or data files
- Ads or pay-to-win mechanics

---

## How to help

See [CONTRIBUTING.md](../CONTRIBUTING.md). High-impact areas: atlas slicing, animation timing, combat readability, balance, macOS packaging.
