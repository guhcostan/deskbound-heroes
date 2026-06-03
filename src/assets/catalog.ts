import type { HeroClass, Rarity, Slot } from '../sim/types'

export const ASSETS = {
  sprites: {
    frame: 96,
    heroes: {
      guardian: {
        idle: '/assets/sprites/guardian-idle.png',
        attack: '/assets/sprites/guardian-attack.png',
      },
      sharpshot: {
        idle: '/assets/sprites/sharpshot-idle.png',
        attack: '/assets/sprites/sharpshot-attack.png',
      },
      oracle: {
        idle: '/assets/sprites/oracle-idle.png',
        cast: '/assets/sprites/oracle-cast.png',
      },
      brawler: {
        idle: '/assets/sprites/brawler-idle.png',
        attack: '/assets/sprites/brawler-attack.png',
      },
      mystic: {
        idle: '/assets/sprites/mystic-idle.png',
        cast: '/assets/sprites/mystic-cast.png',
      },
      sentinel: {
        idle: '/assets/sprites/sentinel-idle.png',
        attack: '/assets/sprites/sentinel-attack.png',
      },
    },
  },
  backgrounds: {
    act: (act: number) => `/assets/backgrounds/act-${Math.min(3, Math.max(1, act))}.png`,
  },
  atlases: {
    gui: '/assets/atlases/deskbound-gui-kit.png',
    items: '/assets/atlases/deskbound-item-icons.png',
    environment: '/assets/atlases/deskbound-environment-atlas.png',
    vfx: '/assets/atlases/deskbound-vfx-atlas.png',
    characters: '/assets/atlases/deskbound-character-atlas.png',
  },
  generated: {
    artDirection: '/assets/generated/deskbound-heroes-art-direction-atlas.png',
    animationSheet: '/assets/generated/deskbound-heroes-animation-reference-sheet.png',
    portalMap: '/assets/generated/deskbound-heroes-portal-map-reference.png',
  },
} as const

type RegionRect = { x: number; y: number; w: number; h: number; slice?: [number, number, number, number] }
type GuiManifest = { atlas: string; size: [number, number]; regions: Record<string, RegionRect> }
type VfxManifest = {
  atlas: string
  size: [number, number]
  cell: number
  regions: Record<string, { col: number; row: number; frames: number }>
}
type EnvManifest = {
  atlas: string
  size: [number, number]
  stripHeight: number
  acts: Record<string, RegionRect>
}

let guiManifest: GuiManifest | null = null
let vfxManifest: VfxManifest | null = null
let envManifest: EnvManifest | null = null

export async function loadAssetManifests() {
  const [gui, vfx, env] = await Promise.all([
    fetch('/assets/atlases/gui-regions.json').then((r) => r.json() as Promise<GuiManifest>),
    fetch('/assets/atlases/vfx-regions.json').then((r) => r.json() as Promise<VfxManifest>),
    fetch('/assets/atlases/environment-regions.json').then((r) => r.json() as Promise<EnvManifest>),
  ])
  guiManifest = gui
  vfxManifest = vfx
  envManifest = env
}

export function guiRegion(id: string): RegionRect | undefined {
  return guiManifest?.regions[id]
}

export function guiBorderImage(id: string): string {
  const region = guiRegion(id)
  if (!region) return ''
  const sheet = guiManifest?.atlas ?? ASSETS.atlases.gui
  return `url("${sheet}") ${-region.x}px ${-region.y}px / ${guiManifest?.size[0]}px ${guiManifest?.size[1]}px no-repeat border-box`
}

/** Applies 9-slice border-image tokens from gui-regions.json to the document root. */
export function applyGuiTheme() {
  if (!guiManifest) return
  const root = document.documentElement
  for (const [id, region] of Object.entries(guiManifest.regions)) {
    if (!region.slice) continue
    const [top, right, bottom, left] = region.slice
    root.style.setProperty(`--gui-${id}-image`, `url("/assets/gui-slices/${id}.png")`)
    root.style.setProperty(`--gui-${id}-slice`, `${top} ${right} ${bottom} ${left} fill`)
    root.style.setProperty(`--gui-${id}-width`, `${top}px ${right}px ${bottom}px ${left}px`)
  }
}

export function vfxRegion(id: string) {
  return vfxManifest?.regions[id]
}

export function environmentForAct(act: number): RegionRect {
  const key = String(Math.min(3, Math.max(1, act)))
  return envManifest?.acts[key] ?? { x: 0, y: 40 + (act - 1) * 280, w: 1536, h: 200 }
}

const FRAME = ASSETS.sprites.frame

export function heroSpriteStyle(heroId: HeroClass, frame = 0, displaySize = 96): string {
  const sheet = ASSETS.sprites.heroes[heroId].idle
  const scale = displaySize / FRAME
  const x = -frame * FRAME * scale
  const sheetWidth = FRAME * 4 * scale
  return [
    `background-image:url("${sheet}")`,
    `background-position:${x}px 0`,
    `background-size:${sheetWidth}px ${displaySize}px`,
    'background-repeat:no-repeat',
  ].join(';')
}

export const ITEM_ICON_CELL = 96

export const ITEM_ICON_BY_SLOT: Record<Slot, { col: number; row: number }> = {
  weapon: { col: 0, row: 0 },
  helm: { col: 1, row: 0 },
  armor: { col: 2, row: 0 },
  boots: { col: 3, row: 0 },
  charm: { col: 4, row: 0 },
  ring: { col: 5, row: 0 },
}

const RARITY_ICON_ROW: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  mythic: 4,
  relic: 5,
  astral: 6,
  cosmic: 7,
}

export function itemIconStyle(slot: Slot, rarity: Rarity = 'common', displaySize = 30): string {
  const { col } = ITEM_ICON_BY_SLOT[slot]
  const row = RARITY_ICON_ROW[rarity] ?? 0
  const cols = 6
  const rows = 8
  const sheet = ASSETS.atlases.items
  return [
    `background-image:url("${sheet}")`,
    `background-position:${-col * displaySize}px ${-row * displaySize}px`,
    `background-size:${cols * displaySize}px ${rows * displaySize}px`,
    'background-repeat:no-repeat',
  ].join(';')
}

export const PORTAL_MAP_BG = ASSETS.generated.portalMap

export function heroPortraitUrl(heroId: HeroClass) {
  return `/assets/portraits/${heroId}.png`
}
