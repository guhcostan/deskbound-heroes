# Avaliação visual — assets e estilos

Screenshots: `docs/screenshots/audit/` — regenerar com `node scripts/capture-audit-screenshots.mjs`

## Status (corrigido)

| Problema | Correção |
|----------|----------|
| `border-image` no atlas inteiro | Slices PNG em `public/assets/gui-slices/` + `npm run assets:gui` |
| Mapa do portal coberto | `.act-lane` semi-transparente sobre `portal-map-reference` |
| Avatares vazios | Retratos PNG em `public/assets/portraits/` + `<img>` no painel Hero |
| Mini 180px sem jogo | Grade CSS com uma linha + `display:none` no manager |
| Fundo Phaser em tiras | PNGs por ato + canvas 720×180 fixo (`Scale.NONE`) |
| GUI com atlas inteiro | `border-image` usa `gui-slices/*.png`, não o sheet 1536×1024 |
| Faixa laranja no ato 1 | Corte do atlas sem o chão deserto (`h: 160` no ato 1) |
| Heróis duplicados | Corte de `deskbound-character-atlas.png` (brawler/mystic/sentinel) |
| Halo cinza em monstros | `keyAlpha` remove matte cinza + re-cut de todos os strips |
| Viewport browser mini | `html.companion-mini` limita a 180px; manager usa `companion-manager` |
| Preload hardcoded | `src/assets/sprite-manifest.ts` + manifest.json |
| Caixa branca no hit (sprites) | Flash via `setTint` em vez de `fillRect` 48×50 |
| Clique no HUD abria manager | `stopPropagation` no rail; canvas abre menu |
| Fundo com barras verdes pesadas | Overlay leve só na linha do chão |
| Backgrounds | `trim` + resize 720×180 + `flatten` no pipeline |

## Pipeline de assets

```bash
npm run assets:cut    # sprites + gui-slices
npm run assets:validate
```

## Referência

- GUI: `public/assets/atlases/gui-regions.json` → `public/assets/gui-slices/*.png`
- Sprites: `scripts/cut-animation-sheet.mjs` (animation sheet + character atlas)
- Playtest: `npm run test:e2e`
