# Playtest — Deskbound Heroes

**Data:** 2026-06-03  
**Método:** Playwright `tests/full-playtest.e2e.js` + revisão visual das capturas  
**Evidência:** `docs/screenshots/playtest/`  
**Servidor:** `npm run dev` → http://127.0.0.1:1420/

## Resumo

| Área | Resultado |
|------|-----------|
| Boot mini (720×180) | OK — combate visível, HUD legível |
| Manager + janelas (Status, Hero, Portal, Sigils, Log) | OK |
| Verbos (equipar, formação, zona/dificuldade, forja, ajustes) | OK |
| Console / page errors no fluxo E2E | Nenhum |
| Fundo Phaser ato 2+ | **Problema** — faixa dupla de bioma |
| Retratos heróis bloqueados | **Problema** — quase invisíveis |
| Layout mobile (manager) | **Problema** — inventário sobreposto |

---

## Achados (por severidade)

### Alta — fundo do ato 2 com “duas paisagens” empilhadas

**O que o jogador vê:** Na faixa de combate, com zona **2-2 heroic** (e similares no ato 2), o cenário mostra uma metade superior (ruínas/montanhas) e uma faixa inferior de caverna, com corte horizontal evidente.

**Reproduzir:**

1. Carregar save de playtest ou ir ao Portal → **heroic** → **2-2**.
2. Observar `#game-strip` / canvas.

**Por que importa:** Quebra imersão e leitura do chão; parece regressão do pipeline de `act-2.png`, não do HUD.

**Provável dono:** `environment-regions.json` (ato 2 `y`/`h`) + `scripts/cut-environment-strips.mjs` (crop `cover` / `position: bottom`).

**Evidência:** `11-strip-after-actions.png`, `13-back-mini.png` (zona 2-3 heroic).

---

### Média — faixa escura no topo do background (ato 1)

**O que o jogador vê:** Banda horizontal escura/vazia no topo do canvas no mini, com o cenário “abaixado”.

**Reproduzir:** Boot em 720×180 com save ato 1 — `01-boot-mini.png`, `01b-strip-mini.png`.

**Por que importa:** Desperdiça ~15–20% da altura útil da faixa 180px.

**Provável dono:** Corte do atlas ato 1 (`acts.1` em `environment-regions.json`) ou flatten/trim no script de ambiente.

---

### Média — retratos dos heróis bloqueados ilegíveis

**O que o jogador vê:** **Brutamonte**, **Mística** e **Sentinela** no picker aparecem como silhueta preta; difícil distinguir classe antes de desbloquear.

**Reproduzir:** Menu → Hero → olhar a fileira inferior do grid.

**Por que importa:** Picker é o principal lugar de descoberta de roster; parece bug de asset, não “bloqueio intencional”.

**Provável dono:** `public/assets/portraits/` ou estilo `.locked` / contraste no `#hero-picker`.

**Evidência:** `04-hero.png`, `08-hero-formation.png`, `15-mobile-manager.png`.

---

### Média — manager em viewport estreito: inventário colapsa

**O que o jogador vê:** Em ~390px de largura, textos de **Inventário** / slots / itens se sobrepõem na janela Hero.

**Reproduzir:** Viewport mobile → Menu → aba Hero com inventário visível.

**Por que importa:** Janela manager pode ser redimensionada ou usada em telas pequenas; equipar fica arriscado.

**Provável dono:** `src/style.css` — grid `.hero-layout` / media queries.

**Evidência:** `15-mobile-manager.png`.

---

### Baixa — mapa do portal parcialmente encoberto

**O que o jogador vê:** Arte de mapa atrás dos botões 1-x / 2-x aparece cortada ou “por baixo” dos lanes.

**Reproduzir:** Portal aberto — `05-portal.png`, `09-portal-heroic.png`.

**Provável dono:** CSS `.portal-map` / `.act-lane` (opacidade e z-index).

---

### Baixa — inconsistência de rótulos de dificuldade

**O que o jogador vê:** Chip **normal** em minúsculas; demais botões em estilo título.

**Reproduzir:** Portal → barra de dificuldade.

**Provável dono:** `src/main.ts` template de `DIFFICULTIES` ou copy em `content.ts`.

---

### Informativo — “letterbox” preto no browser ao voltar ao mini

**O que o jogador vê:** No **browser** com viewport grande, após fechar o manager a página fica com faixa de jogo no topo e resto preto (`13-back-mini` antes do resize no teste).

**Nota:** No app **Tauri**, `setManagerOpen` chama `setSize(720, 180)` — comportamento esperado só no desktop embutido. Playwright agora redimensiona o viewport ao voltar ao mini.

---

## O que passou (smoke completo)

- **Boot:** canvas Phaser, chips Ouro / Zona / Bau, botão Menu.
- **Manager:** dock S/H/P/S/L, faixa 180px no rodapé, painel lateral de stats.
- **Status:** party, skills, conquistas, métricas.
- **Hero:** Ficha + Formação; seleção `sharpshot`; equipar **Lamina RARE**; tab Formação.
- **Portal:** heroic, zona **2-2**, chefe; HUD `#zone` atualiza.
- **Sigils:** fundir, transmutar, comprar sigilo ouro.
- **Log:** painel abre sem erro.
- **Ajustes:** drawer com export/import/motion/UI.
- **Save novo:** boot sem localStorage — ato 1 zona 4, combate coerente (`14-fresh-save-mini.png`).
- **Regressão visual corrigida (vs auditoria):** sem caixa branca no hit, HUD não duplica barra de baú no canvas, GUI com slices (não atlas inteiro), sprites de combate legíveis.

---

## Comandos

```bash
npm run dev
npx playwright test tests/full-playtest.e2e.js --reporter=line
```

Regenerar só capturas (com servidor no ar):

```bash
PLAYTEST_URL=http://127.0.0.1:1420/ npx playwright test tests/full-playtest.e2e.js
```

---

## Correções aplicadas (2026-06-03)

1. **Fundos:** `environment-regions.json` — um panorama por ato (floresta / deserto / caverna); `position` por ato no script de corte.
2. **Retratos:** `brawler` / `mystic` / `sentinel` gerados a partir do animation sheet (visíveis); classe `.is-locked` no picker.
3. **UI:** labels `Normal`…`Torment`; portal map `contain` + lanes semi-transparentes; media query mobile na janela Hero.
4. **Testes:** `npm run test:ci`, `test:e2e`, `test:playtest` — todos passando.
