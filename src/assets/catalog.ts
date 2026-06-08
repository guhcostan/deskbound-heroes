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
  runtime: {
    battleBackdrop: '/assets/runtime/battle-backdrop.png',
    icons: {
      weapon: '/assets/runtime/icons/weapon.png',
      helm: '/assets/runtime/icons/helm.png',
      armor: '/assets/runtime/icons/armor.png',
      boots: '/assets/runtime/icons/boots.png',
      charm: '/assets/runtime/icons/charm.png',
      ring: '/assets/runtime/icons/ring.png',
    },
  },
} as const

const FRAME = ASSETS.sprites.frame

export function heroSpriteStyle(heroId: HeroClass, frame = 0, displaySize: number = FRAME): string {
  const sheet = ASSETS.sprites.heroes[heroId].idle
  const x = -frame * displaySize
  return `url('${sheet}') ${x}px 0px / ${displaySize * 4}px ${displaySize}px no-repeat`
}

export const ITEM_ICON_DISPLAY = 52

export function itemIconStyle(slot: Slot): string {
  return `url('${ASSETS.runtime.icons[slot]}') center / contain no-repeat`
}
