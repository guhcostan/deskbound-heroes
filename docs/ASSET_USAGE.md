# Guia de uso de assets — Deskbound Heroes

Este documento descreve **como usar sprites e atlases corretamente** neste projeto: onde cada asset vive, qual tecnologia consome o quê, e quais erros evitar (com base nos bugs visuais que já apareceram).

Documentação relacionada:

| Tópico | Arquivo / link |
|--------|----------------|
| Pipeline de geração (chroma key, contact sheet) | [ASSETS.md](./ASSETS.md) |
| Regras de produto e viewports | [GAME_DESIGN.md](./GAME_DESIGN.md) |
| Phaser — Loader | [Loader](https://docs.phaser.io/phaser/concepts/loader) |
| Phaser — Sprite & animação | [Sprite](https://docs.phaser.io/phaser/concepts/gameobjects/sprite) |
| Phaser — Image (fundo estático) | [Image](https://docs.phaser.io/phaser/concepts/gameobjects/image) |
| Vite — `public/` | [Static asset handling](https://vite.dev/guide/assets#the-public-directory) |

---

## 1. Três superfícies, três regras

```mermaid
flowchart LR
  subgraph build [Build time]
    CUT["npm run assets:cut"]
    ATLAS["Atlases PNG"]
    STRIP["Sprites 384x96"]
    BG["Backgrounds 720x180"]
    GUI["gui-slices"]
  end
  subgraph dom [DOM — main.ts + style.css]
    PANEL["border-image + gradient"]
    ICON["item atlas CSS"]
    IMG["portraits &lt;img&gt;"]
  end
  subgraph phaser [Phaser — TinyRpgScene]
    SHEET["load.spritesheet 96x96"]
    VFX["vfx-atlas 64x64"]
    BGIMG["battle-bg-act-N"]
  end
  CUT --> STRIP --> SHEET
  CUT --> BG --> BGIMG
  CUT --> GUI --> PANEL
  ATLAS --> CUT
```

| Superfície | Responsável | Pode usar |
|------------|-------------|-----------|
| **Simulação** `src/sim/` | Regras, save | **Nada** de Phaser/DOM/assets |
| **DOM** `src/main.ts` + `style.css` | Manager (Hero, Portal, …) | CSS, `<img>`, `background-image` com helpers em `catalog.ts` |
| **Phaser** `src/game/TinyRpgScene.ts` | Faixa de batalha 720×180 | `load.image`, `load.spritesheet`, `Sprite`, `Image` |

**Nunca** misturar: sim não importa Phaser; Phaser não altera `GameState`.

---

## 2. Layout de arquivos

```text
public/assets/
├── atlases/                    # PNG grandes + *-regions.json
│   ├── deskbound-gui-kit.png
│   ├── gui-regions.json
│   ├── deskbound-item-icons.png
│   ├── deskbound-environment-atlas.png
│   ├── environment-regions.json
│   ├── deskbound-vfx-atlas.png
│   ├── vfx-regions.json
│   └── manifest.json           # índice (metadados)
├── sprites/                    # strips 4×96px (Phaser)
│   ├── guardian-idle.png       # 384×96
│   └── manifest.json           # → src/assets/sprite-manifest.ts
├── portraits/                  # 96×96, UI DOM
├── backgrounds/                # 720×180, Phaser (pré-processados)
├── gui-slices/                 # recortes para border-image CSS
└── generated/                  # sheets de referência (corte)
```

URLs no browser sempre começam com `/assets/...` (Vite serve `public/` na raiz).

---

## 3. Personagens e monstros (Phaser)

### Formato correto

- **Strip horizontal**: `384×96` = 4 frames de `96×96`, fundo **transparente**.
- Gerado por `scripts/cut-animation-sheet.mjs` a partir de:
  - `deskbound-heroes-animation-reference-sheet.png` (guardian, sharpshot, oracle, slime, boar, goblin)
  - `deskbound-character-atlas.png` (brawler, mystic, sentinel)
- Manifest: `public/assets/sprites/manifest.json` → importado em `src/assets/sprite-manifest.ts`.

### Phaser 4 (oficial)

No `preload` da cena:

```javascript
this.load.spritesheet(key, url, { frameWidth: 96, frameHeight: 96 });
```

No `create`:

```javascript
this.anims.create({
  key,
  frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
  frameRate: 8,
  repeat: -1,
});
const sprite = this.add.sprite(x, y, key);
sprite.setOrigin(0.5, 1);  // pés no chão
sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
sprite.play(key);
```

Referência no repo: `TinyRpgScene.preload()` / `createSpriteAnimations()` / `drawHeroSprite()`.

### Chaves de textura

Padrão: `{ator}-{animacao}` via `spriteSheetKey(actor, animation)` — ex. `guardian-idle`, `oracle-cast`, `boar-charge`.

### Coordenadas na faixa 720×180

- Canvas lógico: **720×180**, `Scale.NONE` (sem letterbox).
- Heróis ~`y = 148`, monstros ~`y = 148`, chão desenhado em `drawBackground()` por cima do PNG de fundo.
- `targetX` em `drawHero` é direção de ataque, não posição Y.

### Retratos no manager (DOM)

- **Não** usar `background:` com URL solta no atributo `style`.
- Usar `<img src="${heroPortraitUrl(id)}">` — PNG em `public/assets/portraits/`.
- `heroSpriteStyle()` existe para ícones CSS opcionais; precisa de propriedades separadas (`background-image`, `background-size`, …).

---

## 4. Fundo de batalha (environment)

### Atlas fonte

- `deskbound-environment-atlas.png` — 1536×1024, **3 faixas** empilhadas (atos 1–3).
- Regiões: `environment-regions.json` (`x`, `y`, `w`, `h` por ato).

### Formato consumido pelo Phaser

**Não** usar `setCrop()` no atlas inteiro na runtime — é frágil e gerou faixas duplas / vazios.

Pipeline correto (`scripts/cut-environment-strips.mjs`):

1. `extract` da região do JSON  
2. `trim()` (remove alpha vazio)  
3. `resize(720, 180, { fit: 'cover', position: 'bottom', kernel: nearest })`  
4. `flatten({ background: '#162b2c' })` — mesma cor que `backgroundColor` do Phaser  

Saída: `public/assets/backgrounds/act-{1,2,3}.png` **exatamente 720×180**.

Phaser:

```javascript
this.load.image('battle-bg-act-1', '/assets/backgrounds/act-1.png');
this.add.image(0, 0, key).setOrigin(0, 0).setDisplaySize(720, 180);
```

Trocar ato: `setTexture('battle-bg-act-2')` quando `state.zone.act` muda.

### CSS da faixa

`#game-canvas` fixo em **720×180**; `game-strip` usa `grid-template-columns: 720px …`.

---

## 5. VFX (Phaser)

- Atlas: `deskbound-vfx-atlas.png`, grade **64×64**, 24 colunas (`VFX_COLUMNS = 24`).
- Manifest: `vfx-regions.json` — `col`, `row`, `frames` por efeito.

Carregamento:

```javascript
this.load.spritesheet('vfx-atlas', url, { frameWidth: 64, frameHeight: 64 });
```

Índice do frame (repo):

```text
frameIndex = row * 24 + col + frameNo
```

Os `frames` no JSON são contagem de células **consecutivas** na mesma linha, não multiplicador de coluna.

Implementação: `vfxAtlasFrame()` em `TinyRpgScene.ts`. Sprites de VFX usam `BlendModes.ADD`.

---

## 6. GUI (DOM / CSS)

### O que funciona

- **9-slice** com PNG **recortado** em `public/assets/gui-slices/{id}.png` (de `gui-regions.json`).
- Exemplo em `style.css`:

```css
.panel {
  border: 12px solid transparent;
  border-image: url("/assets/gui-slices/panel-frame.png") 24 fill / 12px stretch;
  background: linear-gradient(...); /* sem url do atlas inteiro */
}
```

- `applyGuiTheme()` define variáveis `--gui-*` a partir de `slice` no JSON (opcional; CSS já referencia slices).

### O que quebra a UI

| Erro | Efeito |
|------|--------|
| `border-image-source: url(atlas 1536×1024)` + `slice: 24` | Recorta o **atlas inteiro**, não só o painel — “bleeding” de UI |
| `background: url(gui-kit) / 1536px 1024px` no `.panel` | Mostra pedaços aleatórios do sheet atrás do conteúdo |
| `border-image` com `cover` em `panel-frame.png` | Distorce ornamento pixel |

`scripts/cut-gui-slices.mjs` gera os PNGs por região; rode com `npm run assets:cut`.

---

## 7. Ícones de itens (DOM)

- Atlas: `deskbound-item-icons.png`, células **96×96**, grade 6×8.
- `itemIconStyle(slot, rarity, displaySize)` em `catalog.ts`:
  - `background-position` negativo por coluna/linha
  - `background-size` = `cols * displaySize` × `rows * displaySize`

Slots → coluna: `ITEM_ICON_BY_SLOT`. Raridade → linha: `RARITY_ICON_ROW`.

**Não** redimensionar só com `width/height` no elemento sem ajustar `background-size`.

---

## 8. Portal (DOM)

- Mapa: `PORTAL_MAP_BG` → `deskbound-heroes-portal-map-reference.png` em `.portal-map` (`background-size: cover`).
- Lanes: fundo semi-opaco `#16191b` — mapa deve aparecer **atrás**, não coberto por faixa opaca sólida.

---

## 9. Vite e Tauri

- Tudo em `public/` é copiado **como está** para `dist/` (`vite build`).
- Paths absolutos `/assets/...` funcionam em dev e preview.
- `loadAssetManifests()` faz `fetch` dos JSON de regiões **antes** de `applyGuiTheme()` e do `new Phaser.Game()` — evita primeiro frame sem tema.

Tauri: mesma webview; janela mini **720×180**, manager **1280×760** (`setManagerOpen` em `main.ts`).

---

## 10. Comandos

```bash
npm run assets:cut       # sprites + backgrounds + gui-slices
npm run assets:validate  # PNGs obrigatórios + backgrounds 720×180
npm run assets:gui       # só gui-slices
npm run assets:contact   # folha de contato QA (output/)
npm run dev              # http://127.0.0.1:1420
```

Depois de mudar atlas ou `environment-regions.json`, **sempre** `assets:cut` + hard refresh (Cmd+Shift+R).

---

## 11. Checklist ao adicionar asset

### Novo herói / monstro animado

1. Linha no sheet de referência (ou `character-atlas`).
2. Entrada em `cut-animation-sheet.mjs` (`y`, `h`, nomes `idle`/`attack`/`cast`).
3. `npm run assets:cut` → verifica `manifest.json` e `portraits/{id}.png`.
4. Mapear monstro em `getMonsterActorKey()` se for inimigo.
5. `npm run assets:validate`.

### Novo ato de fundo

1. Faixa no environment atlas + entrada em `environment-regions.json`.
2. `cut-environment-strips.mjs` → `act-N.png` 720×180.
3. Loop `battle-bg-act-N` em `TinyRpgScene.preload()`.

### Novo ornamento GUI

1. Região em `gui-regions.json` com `slice: [t,r,b,l]`.
2. `cut-gui-slices.mjs` → `gui-slices/{id}.png`.
3. CSS `border-image` apontando para o **slice**, não o atlas.

---

## 12. Erros comuns (lições do projeto)

1. **Atlas inteiro no CSS** — usar slices ou `gui-slices/`.
2. **`setCrop` + `setDisplaySize` no environment atlas** — preferir PNG 720×180 pré-cortado.
3. **`Scale.FIT` com container alto** — barras vazias; usar `NONE` + canvas fixo.
4. **Um ato = duas paisagens** no mesmo strip (floresta + deserto) — ajustar `h`/`y` no JSON ou aceitar como parallax e cortar o chão laranja no ato 1.
5. **Matte cinza nos sprites** — `keyAlpha` em `sprite-cut-utils.mjs`; re-cut com `assets:cut`.
6. **Sim importando Phaser** — quebra fronteiras e testes.

---

## 13. Referência rápida de código

| Necessidade | Onde olhar |
|-------------|------------|
| Paths estáticos | `src/assets/catalog.ts` → `ASSETS` |
| Regiões GUI/VFX/env | `*-regions.json` + `loadAssetManifests()` |
| Preload Phaser | `TinyRpgScene.preload()` |
| Animações | `createSpriteAnimations()` |
| Estilo ícone item | `itemIconStyle()` |
| Retrato herói | `heroPortraitUrl()` |
| Corte sprites | `scripts/cut-animation-sheet.mjs`, `sprite-cut-utils.mjs` |
| Corte fundo | `scripts/cut-environment-strips.mjs` |
| Validação CI | `scripts/validate-assets.mjs` |
