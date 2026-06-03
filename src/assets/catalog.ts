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
  return `url("${sheet}") ${x}px 0 / ${FRAME * 4}px ${FRAME}px no-repeat`
}

/** Item icon grid on deskbound-item-icons.png (6 columns × 96px cells). */
export const ITEM_ICON_CELL = 96

export const ITEM_ICON_BY_SLOT: Record<Slot, { col: number; row: number }> = {
  weapon: { col: 0, row: 0 },
  helm: { col: 1, row: 0 },
  armor: { col: 2, row: 0 },
  boots: { col: 3, row: 0 },
  charm: { col: 4, row: 0 },
  ring: { col: 5, row: 0 },
}

export function itemIconStyle(slot: Slot): string {
  const { col, row } = ITEM_ICON_BY_SLOT[slot]
  const x = -col * ITEM_ICON_CELL
  const y = -row * ITEM_ICON_CELL
  const sheet = ASSETS.atlases.items
  return `url("${sheet}") ${x}px ${y}px / ${ITEM_ICON_CELL * 6}px ${ITEM_ICON_CELL * 4}px no-repeat`
}
