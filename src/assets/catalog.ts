import type { HeroClass, Slot } from '../sim/types'

/** Central asset paths — sprites, atlases, and generated references. */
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
    },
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

const FRAME = ASSETS.sprites.frame

export function heroSpriteStyle(heroId: HeroClass, frame = 0): string {
  const sheet = ASSETS.sprites.heroes[heroId].idle
  const x = -frame * FRAME
  return `url('${sheet}') ${x}px 0px / ${FRAME * 4}px ${FRAME}px no-repeat`
}

/**
 * Item icon atlas: deskbound-item-icons.png — 1254×1254px, 8×8 grid.
 * Each cell: 1254/8 ≈ 156.75px. We display each icon at ITEM_ICON_DISPLAY px.
 *
 * Row layout:
 *  0 = swords/weapons     4 = boots
 *  1 = axes/weapons2      5 = rings/charms (col4+ = necklaces)
 *  2 = helms              6 = gems/misc
 *  3 = armors             7 = materials
 */
const ITEM_ATLAS_SIZE = 1254
const ITEM_ATLAS_COLS = 8
const ITEM_ATLAS_CELL = ITEM_ATLAS_SIZE / ITEM_ATLAS_COLS

export const ITEM_ICON_DISPLAY = 52

export const ITEM_ICON_BY_SLOT: Record<Slot, { col: number; row: number }> = {
  weapon: { col: 0, row: 0 },
  helm:   { col: 0, row: 2 },
  armor:  { col: 0, row: 3 },
  boots:  { col: 0, row: 4 },
  charm:  { col: 4, row: 5 },
  ring:   { col: 0, row: 5 },
}

export function itemIconStyle(slot: Slot): string {
  const { col, row } = ITEM_ICON_BY_SLOT[slot]
  const scaledTotal = Math.round(ITEM_ATLAS_SIZE * ITEM_ICON_DISPLAY / ITEM_ATLAS_CELL)
  const x = -col * ITEM_ICON_DISPLAY
  const y = -row * ITEM_ICON_DISPLAY
  return `url('${ASSETS.atlases.items}') ${x}px ${y}px / ${scaledTotal}px ${scaledTotal}px no-repeat`
}
