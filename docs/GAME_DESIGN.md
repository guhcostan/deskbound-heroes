# Game Design — Deskbound Heroes

## Fantasy

A tiny idle patrol of pixel heroes lives at the edge of your desktop. They fight, loot, and grow while you work.

## Player verbs

1. **Watch** — auto combat on the battle strip (mini mode).
2. **Open manager** — click the strip or Menu.
3. **Equip** — click inventory row or “Equipar melhores”.
4. **Forge** — melt low rarity, transmute nine matching items.
5. **Travel** — pick act/zone, difficulty, challenge boss.
6. **Upgrade** — buy sigils (formation slots, auto-chest, offline cap).
7. **Pin** (macOS) — keep window above other apps.

## Core loop

`tick` → combat → gold/XP → chest progress → drops → zone unlocks → (optional) manager actions → repeat.

Offline progress applies capped ticks on load via `applyOfflineProgress`.

## Failure

Heroes can drop to 0 HP temporarily. No hard game over; regen and skills restore the party over time.

## Session targets

- **Quick check-in (~30s):** equip, change zone, buy one sigil.
- **Idle (hours):** strip runs alone; offline cap limits burst rewards.

## UI surfaces

| Mode | Size | Rule |
|------|------|------|
| Mini | 720×180 | Battle strip + status rail only |
| Manager | 1280×760 | Panels above; battle strip always visible at bottom |

## Architecture boundaries

| Layer | Owns |
|-------|------|
| `src/sim/` | `GameState`, rules, save |
| `src/game/TinyRpgScene.ts` | Sprites, VFX, environment view |
| `src/main.ts` | DOM manager, input → engine calls |
| `src/assets/catalog.ts` | Asset paths and region helpers |

Simulation code must not import Phaser. Phaser must not mutate `GameState`.
