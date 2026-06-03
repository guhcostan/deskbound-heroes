# Game UI — Deskbound Heroes

Direção de interface alinhada ao skill **game-ui-frontend**: DOM para texto e chrome, Phaser só para a faixa de batalha.

## Fantasia e viewpoint

| Item | Escolha |
|------|---------|
| Gênero | Idle RPG pixel de desktop — patrulha na borda da tela |
| Câmera | Lateral 2D, faixa fixa 720×180 |
| Verbos | Assistir combate, abrir manager, equipar, portal, sigils |
| Tom de movimento | Snappy em combate; UI estática ou transições curtas |

## Hierarquia de HUD

### Mini (720×180) — playfield protegido

- **~80%** largura: canvas Phaser (combate).
- **~20%**: rail compacto — ouro, zona, baú em chips; botão Menu.
- Título do jogo **oculto** no mini para não roubar altura.
- Clique na faixa abre manager (exceto botão Menu).

### Manager (1280×760)

- **Primário**: dock de janelas (Status, Hero, Portal, Sigils, Log).
- **Secundário**: Fixar, Mini, drawer **Ajustes** (export/import, motion, escala, reset).
- **Playfield**: mesma faixa 180px no rodapé — sempre visível.
- Painéis flutuam na `window-layer` (scroll horizontal), não cobrem o canvas.

Anti-padrões evitados: barra com 7 botões iguais (dashboard SaaS), painel central permanente sobre o combate, lore expandida no primeiro frame.

## Tokens CSS (`:root`)

- **Palette**: `--gold`, `--mint`, `--phaser-bg`, `--bg-playfield-void`
- **Tipografia**: `--font-ui` (Inter), `--font-display` (Cinzel)
- **Motion**: `--motion-fast`, `--motion-panel`; classe `reduced-motion` + `prefers-reduced-motion`
- **A11y**: `--focus-ring` em `:focus-visible`

## Materiais

- Painéis: `gui-slices` + gradiente (ver [ASSET_USAGE.md](./ASSET_USAGE.md))
- HUD: superfície escura com borda bronze, números tabulares
- Void do manager: gradiente sutil verde (eco da faixa), não preto chapado

## Desktop e mobile

- Desktop: layout acima; manager com painéis lado a lado.
- `max-width: 900px`: faixa empilha canvas + HUD; dock quebra linha.

## Checklist de playtest (UI)

- [x] Mini legível sem abrir menu (ouro, zona, baú).
- [x] Manager: combate ainda visível e animando no rodapé.
- [x] Nenhum painel usa atlas GUI inteiro como fundo.
- [x] Ajustes acessíveis mas não competem com Hero/Portal.
- [x] `reduced-motion` desliga animações Phaser e CSS.
- [x] Foco de teclado visível nos botões.

## Referências de código

| Superfície | Arquivo |
|------------|---------|
| HTML shell | `src/main.ts` |
| Tema | `src/style.css` |
| Combate | `src/game/TinyRpgScene.ts` |
| Assets | `docs/ASSET_USAGE.md` |
