import Phaser from 'phaser'
import { LogicalSize, PhysicalPosition } from '@tauri-apps/api/dpi'
import { currentMonitor } from '@tauri-apps/api/window'
import { getCurrentWindow } from '@tauri-apps/api/window'
import './style.css'
import { TinyRpgScene } from './game/TinyRpgScene'
import { DIFFICULTIES, DIFFICULTY_LABELS } from './sim/constants'
import { HEROES, PETS, RARITY_COLORS, SIGIL_NODES, SKILL_NODES, SLOT_NAMES } from './sim/content'
import {
  ACTS,
  ZONES_PER_ACT,
  buySigilNode,
  buySkillPoint,
  challengeBoss,
  equipBestItems,
  equipItem,
  meltLowRarity,
  setDifficulty,
  setFormation,
  setPortalStage,
  sigilNodeCost,
  tick,
  transmuteRarity,
} from './sim/engine'
import { exportSaveJson, importSaveJson, loadGame, resetGame, saveGame } from './sim/storage'
import {
  applyGuiTheme,
  heroPortraitUrl,
  itemIconStyle,
  loadAssetManifests,
  PORTAL_MAP_BG,
} from './assets/catalog'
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

const WINDOW_POS_KEY = 'deskbound-window-pos'

document.documentElement.classList.add('companion-mini')
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('reduced-motion')
}

if ('__TAURI_INTERNALS__' in window) {
  window.addEventListener('DOMContentLoaded', () => {
    void (async () => {
      await anchorCompanionBottom()
      alwaysOnTop = true
      await setAlwaysOnTop(true)
    })()
  })
}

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
        <div class="manager-chrome" aria-label="Controles da janela">
          <button id="pin-window" type="button" class="chrome-btn">Fixar: off</button>
          <button id="close-manager" type="button" class="chrome-btn chrome-btn--primary">Mini</button>
          <details class="settings-drawer">
            <summary class="chrome-btn">Ajustes</summary>
            <div class="settings-menu" role="group" aria-label="Ajustes avancados">
              <button id="export-save" type="button">Exportar save</button>
              <button id="import-save" type="button">Importar save</button>
              <button id="motion-toggle" type="button">Motion: on</button>
              <button id="ui-scale" type="button" title="Escala da UI">UI: 100%</button>
              <button id="reset" type="button" class="danger-btn">Reset</button>
            </div>
          </details>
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
            <div class="skill-board" id="status-skills"></div>
            <div class="achievement-list" id="status-achievements"></div>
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
            <div class="hero-tabs">
              <button type="button" class="hero-tab is-active" data-hero-tab="sheet">Ficha</button>
              <button type="button" class="hero-tab" data-hero-tab="formation">Formacao</button>
            </div>
            <div class="hero-picker" id="hero-picker"></div>
            <section class="formation-panel is-hidden" id="formation-panel"></section>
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
          <div class="portal-controls">
            <div class="segmented difficulty-row">
              ${DIFFICULTIES.map((d) => `<button data-difficulty="${d}" type="button">${DIFFICULTY_LABELS[d]}</button>`).join('')}
            </div>
            <button id="prev-zone" type="button">Zona anterior</button>
            <button id="next-zone" type="button">Proxima zona</button>
            <button id="boss" type="button">Desafiar chefe</button>
          </div>
          <div class="portal-meta" id="portal-meta"></div>
          <div class="portal-map" id="portal-map"></div>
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
      <aside class="status-rail hud" aria-label="Status da patrulha">
        <p class="hud-brand">Deskbound Heroes</p>
        <div class="hud-stats">
          <div class="hud-chip hud-chip--gold">
            <span class="hud-label">Ouro</span>
            <strong id="gold">0</strong>
          </div>
          <div class="hud-chip">
            <span class="hud-label">Zona</span>
            <strong id="zone">1-1</strong>
          </div>
          <div class="hud-chip hud-chip--chest">
            <span class="hud-label">Bau</span>
            <strong id="chest">0%</strong>
          </div>
        </div>
        <button id="toggle-manager" type="button" class="hud-menu-btn">Menu</button>
      </aside>
    </section>
  </main>
`

void loadAssetManifests().then(() => {
  applyGuiTheme()

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-canvas',
    width: 720,
    height: 180,
    backgroundColor: '#162b2c',
    pixelArt: true,
    scene: [new TinyRpgScene(() => state)],
    scale: {
      mode: Phaser.Scale.NONE,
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
})

window.addEventListener('beforeunload', () => saveGame(state))

function bindControls() {
  document.querySelector<HTMLButtonElement>('#toggle-manager')!.addEventListener('click', (event) => {
    event.stopPropagation()
    void setManagerOpen(!managerOpen)
  })

  document.querySelector<HTMLElement>('.status-rail')!.addEventListener('click', (event) => {
    event.stopPropagation()
  })

  document.querySelector<HTMLElement>('#game-canvas')!.addEventListener('click', () => {
    if (!managerOpen) void setManagerOpen(true)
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
    const zone = state.zone.zone > 1 ? state.zone.zone - 1 : ZONES_PER_ACT
    const act = state.zone.zone > 1 ? state.zone.act : Math.max(1, state.zone.act - 1)
    state = setPortalStage(state, act, state.zone.zone > 1 ? zone : ZONES_PER_ACT)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#next-zone')!.addEventListener('click', () => {
    const zone = state.zone.zone < ZONES_PER_ACT ? state.zone.zone + 1 : 1
    const act = state.zone.zone < ZONES_PER_ACT ? state.zone.act : Math.min(ACTS, state.zone.act + 1)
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
    if (!button?.dataset.sigil) return
    state = buySigilNode(state, button.dataset.sigil)
    renderUi(state)
  })

  document.querySelector<HTMLElement>('#status-skills')!.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-skill]')
    if (!button?.dataset.skill) return
    state = buySkillPoint(state, selectedHero, button.dataset.skill)
    renderUi(state)
  })

  document.querySelectorAll<HTMLButtonElement>('[data-hero-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const tab = button.dataset.heroTab
      document.querySelectorAll<HTMLButtonElement>('[data-hero-tab]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.heroTab === tab)
      })
      const formation = tab === 'formation'
      document.querySelector('#formation-panel')!.classList.toggle('is-hidden', !formation)
      document.querySelector('#hero-detail')!.classList.toggle('is-hidden', formation)
      document.querySelector('#equipment')!.classList.toggle('is-hidden', formation)
      document.querySelector('.inventory-panel')!.classList.toggle('is-hidden', formation)
    })
  })

  document.querySelector<HTMLElement>('#formation-panel')!.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-formation-hero]')
    if (!button?.dataset.formationHero) return
    const id = button.dataset.formationHero as HeroClass
    const order = state.formation.includes(id)
      ? state.formation.filter((h) => h !== id)
      : [...state.formation, id]
    state = setFormation(state, order)
    renderUi(state)
  })

  document.querySelector<HTMLButtonElement>('#export-save')!.addEventListener('click', () => {
    const blob = new Blob([exportSaveJson(state)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'deskbound-heroes-save.json'
    anchor.click()
    URL.revokeObjectURL(url)
  })

  document.querySelector<HTMLButtonElement>('#import-save')!.addEventListener('click', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          state = importSaveJson(String(reader.result))
          renderUi(state)
        } catch {
          addLogLine('Import falhou.')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  })

  document.querySelector<HTMLButtonElement>('#motion-toggle')!.addEventListener('click', () => {
    const on = document.documentElement.classList.toggle('reduced-motion')
    document.querySelector<HTMLButtonElement>('#motion-toggle')!.textContent = `Motion: ${on ? 'off' : 'on'}`
  })

  const UI_SCALES = [0.9, 1, 1.1] as const
  let uiScaleIndex = 1
  document.querySelector<HTMLButtonElement>('#ui-scale')!.addEventListener('click', () => {
    uiScaleIndex = (uiScaleIndex + 1) % UI_SCALES.length
    const scale = UI_SCALES[uiScaleIndex]!
    document.documentElement.style.setProperty('--ui-scale', String(scale))
    document.querySelector<HTMLButtonElement>('#ui-scale')!.textContent = `UI: ${Math.round(scale * 100)}%`
  })

  document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => {
    state = resetGame()
    selectedHero = 'guardian'
    activeWindows = new Set<WindowId>(['hero'])
    renderUi(state)
  })
}

async function anchorCompanionBottom() {
  if (!('__TAURI_INTERNALS__' in window)) return
  const win = getCurrentWindow()
  const monitor = await currentMonitor()
  if (!monitor) return
  const size = await win.outerSize()
  const margin = 16
  const work = monitor.workArea
  const x = work.position.x + work.size.width - size.width - margin
  const y = work.position.y + work.size.height - size.height - margin
  await win.setPosition(new PhysicalPosition(Math.round(x), Math.round(y)))
}

async function setManagerOpen(open: boolean) {
  managerOpen = open
  if (open && activeWindows.size === 0) activeWindows.add('hero')
  document.querySelector<HTMLElement>('#shell')!.classList.toggle('is-mini', !open)
  document.documentElement.classList.toggle('companion-mini', !open)
  document.documentElement.classList.toggle('companion-manager', open)
  document.querySelector<HTMLButtonElement>('#toggle-manager')!.textContent = open ? 'Mini' : 'Menu'

  if ('__TAURI_INTERNALS__' in window) {
    const win = getCurrentWindow()
    if (open) {
      await persistWindowPosition()
      await win.setAlwaysOnTop(alwaysOnTop)
    }
    await win.setSize(new LogicalSize(open ? 1280 : 720, open ? 760 : 180))
    if (!open) {
      await anchorCompanionBottom()
      alwaysOnTop = true
      await win.setAlwaysOnTop(true)
      document.querySelector<HTMLButtonElement>('#pin-window')!.textContent = 'Fixar: on'
      document.querySelector<HTMLElement>('#shell')!.classList.add('is-pinned')
    } else {
      await restoreWindowPosition()
    }
  }
}

async function persistWindowPosition() {
  if (!('__TAURI_INTERNALS__' in window)) return
  const pos = await getCurrentWindow().outerPosition()
  localStorage.setItem(WINDOW_POS_KEY, JSON.stringify({ x: pos.x, y: pos.y }))
}

async function restoreWindowPosition() {
  if (!('__TAURI_INTERNALS__' in window)) return
  const raw = localStorage.getItem(WINDOW_POS_KEY)
  if (!raw) return
  try {
    const { x, y } = JSON.parse(raw) as { x: number; y: number }
    await getCurrentWindow().setPosition(new PhysicalPosition(Math.round(x), Math.round(y)))
  } catch {
    /* ignore */
  }
}

function addLogLine(message: string) {
  state.log = [message, ...state.log].slice(0, 7)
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
  document.querySelector('#status-slots')!.textContent = `${current.unlocks.heroSlots}/6`

  renderWindowVisibility()
  renderStatus(current)
  renderHero(current)
  renderPortal(current)
  renderSigils(current)
  renderStatusSkills(current)
  renderAchievements(current)
  renderFormation(current)
  renderLog(current)
}

function renderStatusSkills(current: GameState) {
  const hero = current.heroes.find((h) => h.id === selectedHero)
  if (!hero) return
  const nodes = SKILL_NODES.filter((n) => n.heroId === hero.id)
  document.querySelector('#status-skills')!.innerHTML = `
    <p class="skill-points">Pontos: ${hero.skillPoints}</p>
    <div class="skill-nodes">
      ${nodes
        .map((node) => {
          const rank = current.skillRanks[hero.id]?.[node.id] ?? 0
          return `<button type="button" data-skill="${node.id}" ${hero.skillPoints <= 0 || rank >= node.maxPoints ? 'disabled' : ''}>${node.name} ${rank}/${node.maxPoints}</button>`
        })
        .join('')}
    </div>
  `
}

function renderAchievements(current: GameState) {
  document.querySelector('#status-achievements')!.innerHTML =
    current.achievements.length > 0
      ? `<ul>${current.achievements.map((id) => `<li>${id}</li>`).join('')}</ul>`
      : '<p>Nenhuma conquista ainda.</p>'
}

function renderFormation(current: GameState) {
  document.querySelector('#formation-panel')!.innerHTML = `
    <p>Selecione a ordem da patrulha (${current.formation.length}/${current.unlocks.heroSlots})</p>
    <div class="formation-grid">
      ${current.heroes
        .filter((h) => h.unlocked)
        .map(
          (hero) => `
          <button type="button" class="${current.formation.includes(hero.id) ? 'is-active' : ''}" data-formation-hero="${hero.id}">
            <img class="avatar ${hero.id}" src="${heroPortraitUrl(hero.id)}" width="26" height="26" alt="" />
            ${HEROES[hero.id].name}
          </button>
        `,
        )
        .join('')}
    </div>
    <p class="pets-label">Pets: ${current.petsUnlocked.length}/${PETS.length}</p>
  `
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
          <img class="avatar ${hero.id}" src="${heroPortraitUrl(hero.id)}" width="34" height="34" alt="" />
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
        <button class="${candidate.id === hero.id ? 'is-active' : ''}${candidate.unlocked ? '' : ' is-locked'}" data-hero="${candidate.id}" type="button">
          <img class="avatar ${candidate.id}" src="${heroPortraitUrl(candidate.id)}" width="36" height="36" alt="" />
          ${HEROES[candidate.id].name}
        </button>
      `,
    )
    .join('')

  document.querySelector('#hero-detail')!.innerHTML = `
    <img class="hero-portrait ${hero.id}" src="${heroPortraitUrl(hero.id)}" width="82" height="96" alt="${definition.name}" />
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
      const iconBg = item
        ? itemIconStyle(item.slot as Slot, item.rarity)
        : itemIconStyle(slot as Slot)
      return `
        <article class="equipment-slot ${item ? '' : 'empty'}">
          <span class="slot-icon" style="${iconBg}"></span>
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
      const iconBg = itemIconStyle(item.slot, item.rarity)
      return `
        <article class="item is-clickable" data-item-id="${item.id}" style="--rarity:${color}">
          <span class="item-icon" style="${iconBg}" title="${SLOT_NAMES[item.slot]}"></span>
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
    <span>${current.zone.difficulty} | ${current.zone.kills}/${current.zone.zone * 3} patrulhas</span>
  `

  const mapEl = document.querySelector<HTMLElement>('#portal-map')!
  mapEl.style.backgroundImage = `url("${PORTAL_MAP_BG}")`

  mapEl.innerHTML = Array.from({ length: ACTS }, (_, actIndex) => {
    const act = actIndex + 1
    return `
      <section class="act-lane">
        <strong>Ato ${act}</strong>
        <div class="act-nodes">
          ${Array.from({ length: ZONES_PER_ACT }, (_, zoneIndex) => {
            const zone = zoneIndex + 1
            const active = current.zone.act === act && current.zone.zone === zone ? 'is-current' : ''
            const boss = zone === ZONES_PER_ACT ? 'is-boss' : ''
            return `
              <button class="map-node ${active} ${boss}" data-act="${act}" data-zone="${zone}" type="button">
                ${act}-${zone}${boss ? ' ★' : ''}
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
  document.querySelector('#sigil-list')!.innerHTML = SIGIL_NODES.map((node) => {
    const rank = current.sigilRanks[node.id] ?? 0
    const cost = rank >= node.maxLevel ? 0 : sigilNodeCost(node, rank)
    const disabled = cost === 0 || current.gold < cost ? 'disabled' : ''
    const body =
      node.id === 'hero-slot'
        ? `Slots: ${current.unlocks.heroSlots}/6`
        : node.id === 'offline-cap'
          ? `Limite: ${current.unlocks.offlineMinutes} min`
          : node.description
    return `
      <article class="sigil-card">
        <div>
          <strong>${node.name} (${rank}/${node.maxLevel})</strong>
          <span>${body}</span>
        </div>
        <button data-sigil="${node.id}" ${disabled} type="button">
          ${cost === 0 ? 'Max' : `${cost} ouro`}
        </button>
      </article>
    `
  }).join('')
}

function renderLog(current: GameState) {
  document.querySelector('#log')!.innerHTML = current.log
    .map((line) => `<li>${line}</li>`)
    .join('')
}
