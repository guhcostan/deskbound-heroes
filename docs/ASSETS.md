# Asset Pipeline

> **Como consumir assets no código (Phaser, CSS, DOM)?** Ver [ASSET_USAGE.md](./ASSET_USAGE.md).

Deskbound Heroes uses original project-owned pixel-art assets generated for this repository. The current asset drop covers the core surfaces needed for a complete desktop idle RPG UI and battle strip.

## Final Atlases

All final atlas PNGs have alpha transparency and live in `public/assets/atlases/`.

| Atlas | Purpose |
| --- | --- |
| `deskbound-gui-kit.png` | Window frames, title bars, bars, buttons, tabs, slots, counters, dock controls, and UI ornaments. |
| `deskbound-item-icons.png` | Equipment, loot, materials, gems, coins, chests, keys, relics, and upgrade icons. |
| `deskbound-environment-atlas.png` | Parallax battle-strip backgrounds, ground tiles, props, portals, chests, and stage markers. |
| `deskbound-vfx-atlas.png` | Projectiles, slashes, hit sparks, healing pulses, portal effects, drops, level-up, and rarity glows. |
| `deskbound-character-atlas.png` | Additional hero, monster, and boss animation rows for future sprite cutting. |

The raw chroma-key source images are preserved in `public/assets/generated/raw/`.

## References

The atlas registry is in:

```text
public/assets/atlases/manifest.json
```

The generated contact sheet used for QA is saved locally under:

```text
output/playtest/final-asset-atlases-contact.png
```

`output/` is intentionally ignored by git, so generate a new contact sheet when reviewing a fresh asset batch.

## Regeneration Notes

Use the built-in image generation flow first. For transparent assets, generate on a flat `#00ff00` chroma-key background, copy the raw PNG into `public/assets/generated/raw/`, then run:

```bash
python3 ~/.codex/skills/.system/imagegen/scripts/remove_chroma_key.py \
  --input public/assets/generated/raw/<source>.png \
  --out public/assets/atlases/<final>.png \
  --auto-key border \
  --soft-matte \
  --transparent-threshold 12 \
  --opaque-threshold 220 \
  --despill
```

Create a contact sheet:

```bash
npm run assets:contact
```

## Policy

Do not import sprites, UI panels, icons, logos, screenshots, or extracted files from commercial games. The visual direction can study compact desktop idle RPG patterns, but shipped assets must remain original.
