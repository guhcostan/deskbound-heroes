import Phaser from 'phaser'
import { LogicalSize, PhysicalPosition } from '@tauri-apps/api/dpi'
import { currentMonitor, getCurrentWindow } from '@tauri-apps/api/window'
import './style.css'
import { TinyRpgScene } from './game/TinyRpgScene'
import { HEROES, RARITY_COLORS, SLOT_NAMES } from './sim/content'
import {
  buySigilUpgrade,
  challengeBoss,
  equipBestItems,
  equipItem,
  meltLowRarity,
  setDifficulty,
  setPortalStage,
  sigilUpgradeCost,
  tick,
  transmuteRarity,
} from './sim/engine'
import { loadGame, resetGame, saveGame } from './sim/storage'
import { heroSpriteStyle, itemIconStyle } from './assets/catalog'
import type { GameState, HeroClass, Slot } from './sim/types'

type WindowId = 'status' | 'hero' | 'portal' | 'sigils' | 'log'

const WINDOW_LABELS: Record<WindowId, string> = {
  status: 'Status',
  hero: 'Hero',
  portal: 'Portal',
  sigils: 'Sigils',
  log: 'Log',
}

let state = loadGame()
let managerOpen = false
let alwaysOnTop = false
let selectedHero: HeroClass = 'guardian'
let activeWindows = new Set<WindowId>(['hero'])

const MINI_WINDOW = { width: 720, height: 180 }
const MANAGER_WINDOW = { width: 1280, height: 760 }
const DESKTOP_MARGIN = 14

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="app-shell is-mini" id="shell">
    <section class="manager" id="manager" aria-label="Menu de heroi">
      <header class="manager-topbar">
        <nav class="window-dock" aria-label="Janelas">
          ${Object.entries(WINDOW_LABELS)
            .map(
              ([id, label]) => `
                <button class="dock-button" data-toggle-window="${id}" type="button">
                  <span>${label.slice(0, 1)}</span>${label}
                </button>
              `,
            )
            .join('')}
        </nav>
        <div class="top-actions">
          <button id="pin-window" type="button">Fixar: off</button>
          <button id="close-manager" type="button">Mini</button>
          <button id="reset" type="button">Reset</button>
        </div>
      </header>

      <section class="window-layer">
        <article class="panel manager-window status-window" data-window="status">
          <header>
            <h1>Status</h1>
            <button class="icon-button" data-close-window="status" type="button" aria-label="Fechar Status">X</button>
          </header>
          <div class="status-grid">
            <div class="stat-scroll" id="status-party"></div>
            <div class="progress-box">
              <div class="metric"><span>Ouro</span><strong id="status-gold">0</strong></div>
              <div class="metric"><span>Bau</span><strong id="status-chest">0%</strong></div>
              <div class="metric"><span>Offline</span><strong id="status-offline">20 min</strong></div>
              <div class="metric"><span>Slots</span><strong id="status-slots">1/3</strong></div>
            </div>
          </div>
        </article>

        <article class="panel manager-window hero-window" data-window="hero">
          <header>
            <h1>Hero</h1>
            <button class="icon-button" data-close-window="hero" type="button" aria-label="Fechar Hero">X</button>
          </header>
          <div class="hero-layout">
            <div class="hero-picker" id="hero-picker"></div>
            <section class="hero-sheet" id="hero-detail"></section>
            <section class="equipment-grid" id="equipment"></section>
            <section class="inventory-panel">
              <div class="subbar">
                <strong>Inventario</strong>
                <button id="equip" type="button">Equipar melhores</button>
              </div>
              <div id="inventory" class="inventory"></div>
            </section>
          </div>
        </article>

        <article class="panel manager-window portal-window" data-window="portal">
          <header>
            <h1>Portal</h1>
            <button class="icon-button" data-close-window="portal" type="button" aria-label="Fechar Portal">X</button>
          </header>
          <div class="portal-content">
            <div class="portal-bg"></div>
            <div class="portal-controls">
              <div class="segmented">
                <button data-difficulty="normal" type="button">Normal</button>
                <button data-difficulty="heroic" type="button">Heroic</button>
              </div>
              <button id="prev-zone" type="button">Zona anterior</button>
              <button id="next-zone" type="button">Proxima zona</button>
              <button id="boss" type="button">Desafiar chefe</button>
            </div>
            <div class="portal-meta" id="portal-meta"></div>
            <div class="portal-map" id="portal-map"></div>
          </div>
        </article>

        <article class="panel manager-window sigils-window" data-window="sigils">
          <header>
            <h1>Sigils</h1>
            <button class="icon-button" data-close-window="sigils" type="button" aria-label="Fechar Sigils">X</button>
          </header>
          <div class="forge-actions">
            <button id="melt" type="button">Fundir comuns</button>
            <button id="transmute" type="button">Transmutar comum</button>
          </div>
          <div class="sigil-list" id="sigil-list"></div>
        </article>

        <article class="panel manager-window log-window" data-window="log">
          <header>
            <h1>Log</h1>
            <button class="icon-button" data-close-window="log" type="button" aria-label="Fechar Log">X</button>
          </header>
          <ol id="log" class="log"></ol>
        </article>
      </section>
    </section>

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

  document.querySelector<HTMLButtonElement>('#pin-window')!.addEventListener('click', () => {
    void setAlwaysOnTop(!alwaysOnTop)
  })

  document.querySelectorAll<HTMLButtonElement>('[data-toggle-window]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.toggleWindow as WindowId
      if (activeWindows.has(id)) {
        activeWindows.delete(id)
      } else {
        activeWindows.add(id)
      }
      if (activeWindows.size === 0) activeWindows.add('hero')
      renderUi(state)
    })
  })

  document.querySelectorAll<HTMLButtonElement>('[data-close-window]').forEach((button) => {
    button.addEventListener('click', () => {
      activeWindows.delete(button.dataset.closeWindow as WindowId)
      if (activeWindows.size === 0) activeWindows.add('hero')
      renderUi(state)
    })
  })

  document.querySelector<HTMLElement>('#hero-picker')!.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hero]')
    if (!button) return
    selectedHero = button.dataset.hero as HeroClass
    renderUi(state)
  })

  document.querySelector<HTMLElement>('#portal-map')!.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-act][data-zone]')
    if (!button) return
    state = setPortalStage(state, Number(button.dataset.act), Number(button.dataset.zone))
    renderUi(state)
  })

  document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((button) => {
    button.addEventListener('click', () => {
      state = setDifficulty(state, button.dataset.difficulty as GameState['zone']['difficulty'])
      renderUi(state)
    })
  })

  document.querySelector<HTMLButtonElement>('#prev-zone')!.addEventListener('click', () => {
    const zone = state.zone.zone > 1 ? state.zone.zone - 1 : 1
    const act = state.zone.zone > 1 ? state.zone.act : Math.max(1, state.zone.act - 1)
    state = setPortalStage(state, act, state.zone.zone > 1 ? zone : 6)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#next-zone')!.addEventListener('click', () => {
    const zone = state.zone.zone < 6 ? state.zone.zone + 1 : 1
    const act = state.zone.zone < 6 ? state.zone.act : Math.min(3, state.zone.act + 1)
    state = setPortalStage(state, act, zone)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#boss')!.addEventListener('click', () => {
    state = challengeBoss(state)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#equip')!.addEventListener('click', () => {
    for (const hero of state.heroes.filter((candidate) => candidate.unlocked)) {
      state = equipBestItems(state, hero.id)
    }
    renderUi(state)
  })

  document.querySelector<HTMLElement>('#inventory')!.addEventListener('click', (event) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-item-id]')
    if (!row?.dataset.itemId) return
    state = equipItem(state, selectedHero, row.dataset.itemId)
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

  document.querySelector<HTMLElement>('#sigil-list')!.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-sigil]')
    if (!button) return
    state = buySigilUpgrade(state, button.dataset.sigil as Parameters<typeof buySigilUpgrade>[1])
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => {
    state = resetGame()
    selectedHero = 'guardian'
    activeWindows = new Set<WindowId>(['hero'])
    renderUi(state)
  })
}

async function setManagerOpen(open: boolean) {
  managerOpen = open
  if (open && activeWindows.size === 0) activeWindows.add('hero')
  document.querySelector<HTMLElement>('#shell')!.classList.toggle('is-mini', !open)
  document.querySelector<HTMLButtonElement>('#toggle-manager')!.textContent = open ? 'Mini' : 'Menu'

  if ('__TAURI_INTERNALS__' in window) {
    await resizeCompanionWindow(open ? MANAGER_WINDOW : MINI_WINDOW)
  }
}

async function resizeCompanionWindow(size: typeof MINI_WINDOW) {
  const appWindow = getCurrentWindow()
  await appWindow.setSize(new LogicalSize(size.width, size.height))

  const monitor = await currentMonitor()
  if (!monitor) return

  const scaleFactor = await appWindow.scaleFactor()
  const workArea = monitor.workArea
  const physicalWidth = Math.round(size.width * scaleFactor)
  const physicalHeight = Math.round(size.height * scaleFactor)
  const margin = Math.round(DESKTOP_MARGIN * scaleFactor)
  const x = workArea.position.x + Math.max(0, Math.round((workArea.size.width - physicalWidth) / 2))
  const y = workArea.position.y + Math.max(0, workArea.size.height - physicalHeight - margin)

  await appWindow.setPosition(new PhysicalPosition(x, y))
}

async function setAlwaysOnTop(value: boolean) {
  alwaysOnTop = value
  document.querySelector<HTMLButtonElement>('#pin-window')!.textContent = `Fixar: ${value ? 'on' : 'off'}`
  document.querySelector<HTMLElement>('#shell')!.classList.toggle('is-pinned', value)

  if ('__TAURI_INTERNALS__' in window) {
    await getCurrentWindow().setAlwaysOnTop(value)
  }
}

function renderUi(current: GameState) {
  document.querySelector('#gold')!.textContent = current.gold.toString()
  document.querySelector('#zone')!.textContent =
    `${current.zone.act}-${current.zone.zone} ${current.zone.difficulty}`
  document.querySelector('#chest')!.textContent =
    `${Math.floor((current.chestProgress / 12) * 100)}%`
  document.querySelector('#status-gold')!.textContent = current.gold.toString()
  document.querySelector('#status-chest')!.textContent =
    `${Math.floor((current.chestProgress / 12) * 100)}%`
  document.querySelector('#status-offline')!.textContent = `${current.unlocks.offlineMinutes} min`
  document.querySelector('#status-slots')!.textContent = `${current.unlocks.heroSlots}/3`

  renderWindowVisibility()
  renderStatus(current)
  renderHero(current)
  renderPortal(current)
  renderSigils(current)
  renderLog(current)
}

function renderWindowVisibility() {
  document.querySelectorAll<HTMLElement>('[data-window]').forEach((panel) => {
    panel.classList.toggle('is-open', activeWindows.has(panel.dataset.window as WindowId))
  })
  document.querySelectorAll<HTMLButtonElement>('[data-toggle-window]').forEach((button) => {
    button.classList.toggle('is-active', activeWindows.has(button.dataset.toggleWindow as WindowId))
  })
}

function renderStatus(current: GameState) {
  document.querySelector('#status-party')!.innerHTML = current.heroes
    .map((hero) => {
      const definition = HEROES[hero.id]
      const unlocked = hero.unlocked ? '' : 'locked'
      const hpPct = Math.max(0, Math.min(100, (hero.hp / definition.maxHp) * 100))
      const xpPct = Math.max(0, Math.min(100, (hero.xp / (hero.level * 80)) * 100))
      return `
        <article class="hero-card ${unlocked}">
          <div class="avatar ${hero.id}" style="background:${heroSpriteStyle(hero.id, 0, 48)}"></div>
          <div>
            <strong>${definition.name}</strong>
            <span>${definition.role}</span>
            <div class="bar"><i style="width:${hpPct}%"></i></div>
            <div class="bar xp"><i style="width:${xpPct}%"></i></div>
          </div>
        </article>
      `
    })
    .join('')
}

function renderHero(current: GameState) {
  const hero = current.heroes.find((candidate) => candidate.id === selectedHero) ?? current.heroes[0]!
  const definition = HEROES[hero.id]
  const equipment = current.equipped[hero.id]

  document.querySelector('#hero-picker')!.innerHTML = current.heroes
    .map(
      (candidate) => `
        <button class="${candidate.id === hero.id ? 'is-active' : ''}" data-hero="${candidate.id}" type="button">
          <span class="avatar ${candidate.id}" style="background:${heroSpriteStyle(candidate.id, 0, 48)}"></span>
          ${HEROES[candidate.id].name}
        </button>
      `,
    )
    .join('')

  document.querySelector('#hero-detail')!.innerHTML = `
    <div class="hero-portrait ${hero.id}" style="background:${heroSpriteStyle(hero.id)}"></div>
    <div>
      <h2>${definition.name}</h2>
      <p>${definition.role}</p>
      <dl>
        <div><dt>Nivel</dt><dd>${hero.level}</dd></div>
        <div><dt>HP</dt><dd>${Math.round(hero.hp)}/${definition.maxHp}</dd></div>
        <div><dt>Ataque</dt><dd>${definition.attack}</dd></div>
        <div><dt>Defesa</dt><dd>${definition.defense}</dd></div>
        <div><dt>Skill</dt><dd>${definition.skill.name}</dd></div>
      </dl>
    </div>
  `

  document.querySelector('#equipment')!.innerHTML = Object.entries(SLOT_NAMES)
    .map(([slot, label]) => {
      const item = equipment[slot as keyof typeof equipment]
      const iconBg = item ? itemIconStyle(item.slot as Slot) : itemIconStyle(slot as Slot)
      return `
        <article class="equipment-slot ${item ? '' : 'empty'}">
          <span class="slot-icon" style="background:${iconBg}"></span>
          <strong>${label}</strong>
          <small>${item ? `${item.name} +${item.power}` : 'Vazio'}</small>
        </article>
      `
    })
    .join('')

  document.querySelector('#inventory')!.innerHTML = current.inventory
    .slice(0, 30)
    .map((item) => {
      const color = RARITY_COLORS[item.rarity]
      const iconBg = itemIconStyle(item.slot)
      return `
        <article class="item is-clickable" data-item-id="${item.id}" style="--rarity:${color}">
          <span class="item-icon" style="background:${iconBg}" title="${SLOT_NAMES[item.slot]}"></span>
          <div>
            <strong>${item.name}</strong>
            <span>${SLOT_NAMES[item.slot]} | Nv. ${item.level} | +${item.power}</span>
          </div>
        </article>
      `
    })
    .join('')
}

function renderPortal(current: GameState) {
  document.querySelector('#portal-meta')!.innerHTML = `
    <strong>Ato ${current.zone.act} / Zona ${current.zone.zone}</strong>
    <span>${current.zone.difficulty} | ${current.zone.kills}/${current.zone.zone * 4} patrulhas</span>
  `

  document.querySelector('#portal-map')!.innerHTML = Array.from({ length: 3 }, (_, actIndex) => {
    const act = actIndex + 1
    return `
      <section class="act-lane">
        <strong>Ato ${act}</strong>
        <div>
          ${Array.from({ length: 6 }, (_, zoneIndex) => {
            const zone = zoneIndex + 1
            const active = current.zone.act === act && current.zone.zone === zone ? 'is-current' : ''
            return `
              <button class="map-node ${active}" data-act="${act}" data-zone="${zone}" type="button">
                ${act}-${zone}
              </button>
            `
          }).join('')}
        </div>
      </section>
    `
  }).join('')

  document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.difficulty === current.zone.difficulty)
  })
}

function renderSigils(current: GameState) {
  const sigils = [
    {
      id: 'hero-slot',
      title: 'Formacao',
      body: `Slots ativos: ${current.unlocks.heroSlots}/3`,
    },
    {
      id: 'auto-chest',
      title: 'Bau automatico',
      body: current.unlocks.autoOpenChest ? 'Ativo' : 'Acelera abertura de baus',
    },
    {
      id: 'offline-cap',
      title: 'Memoria offline',
      body: `Limite: ${current.unlocks.offlineMinutes} min`,
    },
  ] as const

  document.querySelector('#sigil-list')!.innerHTML = sigils
    .map((sigil) => {
      const cost = sigilUpgradeCost(current, sigil.id)
      const disabled = cost === 0 || current.gold < cost ? 'disabled' : ''
      return `
        <article class="sigil-card">
          <div>
            <strong>${sigil.title}</strong>
            <span>${sigil.body}</span>
          </div>
          <button data-sigil="${sigil.id}" ${disabled} type="button">
            ${cost === 0 ? 'Ativo' : `${cost} ouro`}
          </button>
        </article>
      `
    })
    .join('')
}

function renderLog(current: GameState) {
  document.querySelector('#log')!.innerHTML = current.log
    .map((line) => `<li>${line}</li>`)
    .join('')
}
