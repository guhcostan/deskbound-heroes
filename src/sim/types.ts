export type HeroClass = 'guardian' | 'sharpshot' | 'oracle'

export type Rarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'mythic'
  | 'relic'
  | 'astral'
  | 'cosmic'

export type Slot = 'weapon' | 'helm' | 'armor' | 'boots' | 'charm' | 'ring'

export interface HeroDefinition {
  id: HeroClass
  name: string
  role: string
  maxHp: number
  attack: number
  attackSpeed: number
  defense: number
  skill: {
    name: string
    cooldown: number
    power: number
    kind: 'damage' | 'heal' | 'buff'
  }
}

export interface HeroState {
  id: HeroClass
  level: number
  xp: number
  hp: number
  skillCooldown: number
  attackTimer: number
  unlocked: boolean
}

export interface MonsterDefinition {
  id: string
  name: string
  maxHp: number
  attack: number
  gold: number
  xp: number
}

export interface MonsterState {
  instanceId: string
  id: string
  name: string
  hp: number
  maxHp: number
  attack: number
  attackTimer: number
  isBoss?: boolean
}

export type CombatEvent =
  | {
      type: 'hero-attack'
      at: number
      heroId: HeroClass
      targetInstanceId: string
      damage: number
      attackKind: 'melee' | 'arrow'
    }
  | {
      type: 'hero-skill'
      at: number
      heroId: HeroClass
      targetInstanceId?: string
      amount: number
      skillKind: HeroDefinition['skill']['kind']
    }
  | {
      type: 'monster-attack'
      at: number
      monsterInstanceId: string
      targetHeroId: HeroClass
      damage: number
    }
  | {
      type: 'monster-defeated'
      at: number
      monsterInstanceId: string
      monsterName: string
    }
  | {
      type: 'item-drop'
      at: number
      item: ItemDefinition
    }

export interface ItemDefinition {
  id: string
  name: string
  slot: Slot
  rarity: Rarity
  level: number
  power: number
  value: number
}

export interface ZoneState {
  act: number
  zone: number
  difficulty: 'normal' | 'heroic'
  kills: number
}

export interface UnlocksState {
  autoOpenChest: boolean
  offlineMinutes: number
  heroSlots: number
}

export interface GameState {
  version: 1
  now: number
  gold: number
  chestProgress: number
  nextItemId: number
  heroes: HeroState[]
  monsters: MonsterState[]
  inventory: ItemDefinition[]
  equipped: Record<HeroClass, Partial<Record<Slot, ItemDefinition>>>
  zone: ZoneState
  unlocks: UnlocksState
  events: CombatEvent[]
  log: string[]
}
