import Phaser from 'phaser'
import { LogicalSize } from '@tauri-apps/api/dpi'
import { getCurrentWindow } from '@tauri-apps/api/window'
import './style.css'
import { TinyRpgScene } from './game/TinyRpgScene'
import { RARITY_COLORS, SLOT_NAMES } from './sim/content'
import {
  equipBestItems,
  meltLowRarity,
  tick,
  transmuteRarity,
} from './sim/engine'
import { loadGame, resetGame, saveGame } from './sim/storage'
import type { GameState, HeroClass } from './sim/types'

let state = loadGame()
let managerOpen = false

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="app-shell is-mini" id="shell">
    <section class="game-strip" id="game-strip" title="Clique para abrir o menu">
      <div id="game-canvas" aria-label="Campo de batalha"></div>
      <aside class="status-rail">
        <div class="brand">Deskbound Heroes</div>
        <div class="metric"><span>Ouro</span><strong id="gold">0</strong></div>
        <div class="metric"><span>Ato/Zona</span><strong id="zone">1-1</strong></div>
        <div class="metric"><span>Bau</span><strong id="chest">0%</strong></div>
        <button id="toggle-manager" type="button">Menu</button>
      </aside>
    </section>

    <section class="manager">
      <div class="panel party-panel">
        <header>
          <h1>Formacao</h1>
          <div class="actions">
            <button id="close-manager" type="button">Mini</button>
            <button id="reset" type="button" title="Reiniciar save">Reset</button>
          </div>
        </header>
        <div id="party" class="party"></div>
      </div>

      <div class="panel inventory-panel">
        <header>
          <h2>Inventario</h2>
          <div class="actions">
            <button id="equip" type="button">Equipar melhores</button>
            <button id="melt" type="button">Fundir comuns</button>
            <button id="transmute" type="button">Transmutar</button>
          </div>
        </header>
        <div id="inventory" class="inventory"></div>
      </div>

      <div class="panel log-panel">
        <header>
          <h2>Diario</h2>
        </header>
        <ol id="log" class="log"></ol>
      </div>
    </section>
  </main>
`

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-canvas',
  width: 720,
  height: 180,
  backgroundColor: '#162b2c',
  pixelArt: true,
  scene: [new TinyRpgScene(() => state)],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
})

bindControls()
void setManagerOpen(false)
renderUi(state)

setInterval(() => {
  state = tick(state, 250)
  renderUi(state)
}, 250)

setInterval(() => saveGame(state), 4000)
window.addEventListener('beforeunload', () => saveGame(state))

function bindControls() {
  document.querySelector<HTMLButtonElement>('#toggle-manager')!.addEventListener('click', (event) => {
    event.stopPropagation()
    void setManagerOpen(!managerOpen)
  })

  document.querySelector<HTMLElement>('#game-strip')!.addEventListener('click', () => {
    if (!managerOpen) {
      void setManagerOpen(true)
    }
  })

  document.querySelector<HTMLButtonElement>('#close-manager')!.addEventListener('click', () => {
    void setManagerOpen(false)
  })

  document.querySelector<HTMLButtonElement>('#equip')!.addEventListener('click', () => {
    for (const hero of state.heroes.filter((candidate) => candidate.unlocked)) {
      state = equipBestItems(state, hero.id)
    }
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#melt')!.addEventListener('click', () => {
    state = meltLowRarity(state)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#transmute')!.addEventListener('click', () => {
    state = transmuteRarity(state, 'common')
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => {
    state = resetGame()
    renderUi(state)
  })
}

async function setManagerOpen(open: boolean) {
  managerOpen = open
  document.querySelector<HTMLElement>('#shell')!.classList.toggle('is-mini', !open)
  document.querySelector<HTMLButtonElement>('#toggle-manager')!.textContent = open ? 'Mini' : 'Menu'

  if ('__TAURI_INTERNALS__' in window) {
    await getCurrentWindow().setSize(new LogicalSize(open ? 980 : 720, open ? 620 : 180))
  }
}

function renderUi(current: GameState) {
  document.querySelector('#gold')!.textContent = current.gold.toString()
  document.querySelector('#zone')!.textContent =
    `${current.zone.act}-${current.zone.zone} ${current.zone.difficulty}`
  document.querySelector('#chest')!.textContent =
    `${Math.floor((current.chestProgress / 12) * 100)}%`

  document.querySelector('#party')!.innerHTML = current.heroes
    .map((hero) => {
      const unlocked = hero.unlocked ? '' : 'locked'
      const hpMax = heroMaxHp(hero.id)
      return `
        <article class="hero-card ${unlocked}">
          <div class="avatar ${hero.id}"></div>
          <div>
            <strong>${heroName(hero.id)}</strong>
            <span>Nv. ${hero.level} | HP ${Math.round(hero.hp)}/${hpMax}</span>
          </div>
        </article>
      `
    })
    .join('')

  document.querySelector('#inventory')!.innerHTML = current.inventory
    .slice(0, 24)
    .map((item) => {
      const color = RARITY_COLORS[item.rarity]
      return `
        <article class="item" style="--rarity:${color}">
          <span class="item-icon">${SLOT_NAMES[item.slot].slice(0, 1)}</span>
          <div>
            <strong>${item.name}</strong>
            <span>${SLOT_NAMES[item.slot]} | Nv. ${item.level} | +${item.power}</span>
          </div>
        </article>
      `
    })
    .join('')

  document.querySelector('#log')!.innerHTML = current.log
    .map((line) => `<li>${line}</li>`)
    .join('')
}

function heroName(id: HeroClass) {
  return {
    guardian: 'Guardiao',
    sharpshot: 'Atiradora',
    oracle: 'Oraculo',
  }[id]
}

function heroMaxHp(id: HeroClass) {
  return {
    guardian: 135,
    sharpshot: 82,
    oracle: 95,
  }[id]
}
