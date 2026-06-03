import type {
  ChestDefinition,
  HeroClass,
  HeroDefinition,
  MonsterDefinition,
  PetDefinition,
  Rarity,
  SigilNodeDefinition,
  SkillNodeDefinition,
  Slot,
} from './types'

export const HEROES: Record<HeroClass, HeroDefinition> = {
  guardian: {
    id: 'guardian',
    name: 'Guardiao',
    role: 'Linha de frente',
    maxHp: 135,
    attack: 13,
    attackSpeed: 1.35,
    defense: 6,
    skill: { name: 'Escudo Solar', cooldown: 8, power: 34, kind: 'damage' },
  },
  sharpshot: {
    id: 'sharpshot',
    name: 'Atiradora',
    role: 'Dano rapido',
    maxHp: 82,
    attack: 18,
    attackSpeed: 0.85,
    defense: 2,
    skill: { name: 'Rajada Lunar', cooldown: 6, power: 46, kind: 'damage' },
  },
  oracle: {
    id: 'oracle',
    name: 'Oraculo',
    role: 'Cura e suporte',
    maxHp: 95,
    attack: 8,
    attackSpeed: 1.55,
    defense: 3,
    skill: { name: 'Pulso Vital', cooldown: 7, power: 32, kind: 'heal' },
  },
  brawler: {
    id: 'brawler',
    name: 'Brutamonte',
    role: 'Golpes pesados',
    maxHp: 150,
    attack: 15,
    attackSpeed: 1.5,
    defense: 5,
    skill: { name: 'Impacto Trovejante', cooldown: 9, power: 40, kind: 'damage' },
  },
  mystic: {
    id: 'mystic',
    name: 'Mistica',
    role: 'Magia arcana',
    maxHp: 88,
    attack: 10,
    attackSpeed: 1.4,
    defense: 2,
    skill: { name: 'Orbe Astral', cooldown: 6, power: 44, kind: 'damage' },
  },
  sentinel: {
    id: 'sentinel',
    name: 'Sentinela',
    role: 'Arqueira elite',
    maxHp: 90,
    attack: 17,
    attackSpeed: 0.9,
    defense: 3,
    skill: { name: 'Flecha Vinculante', cooldown: 7, power: 38, kind: 'damage' },
  },
}

export const ALL_HERO_IDS = Object.keys(HEROES) as HeroClass[]

export const MONSTERS: MonsterDefinition[] = [
  { id: 'mossling', name: 'Musguinho', maxHp: 52, attack: 5, gold: 7, xp: 9 },
  { id: 'thorn_imp', name: 'Diabrete Espinho', maxHp: 76, attack: 7, gold: 10, xp: 13 },
  { id: 'cinder_bat', name: 'Morcego Cinza', maxHp: 61, attack: 9, gold: 12, xp: 14 },
  { id: 'old_golem', name: 'Golem Antigo', maxHp: 145, attack: 11, gold: 20, xp: 26 },
]

export const RARITIES: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'mythic',
  'relic',
  'astral',
  'cosmic',
]

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#d8d3c7',
  uncommon: '#72d66b',
  rare: '#67a8ff',
  epic: '#b06cff',
  mythic: '#ffb04f',
  relic: '#ff5b5b',
  astral: '#5ff1e8',
  cosmic: '#f8f06a',
}

export const SLOT_NAMES: Record<Slot, string> = {
  weapon: 'Arma',
  helm: 'Elmo',
  armor: 'Armadura',
  boots: 'Botas',
  charm: 'Amuleto',
  ring: 'Anel',
}

export const ITEM_NAMES: Record<Slot, string[]> = {
  weapon: ['Lamina', 'Arco', 'Cajado', 'Machado'],
  helm: ['Capuz', 'Elmo', 'Coroa', 'Mascara'],
  armor: ['Tunica', 'Couraca', 'Manto', 'Peitoral'],
  boots: ['Botas', 'Grevas', 'Sandalias', 'Passos'],
  charm: ['Talismã', 'Medalhao', 'Cristal', 'Insignia'],
  ring: ['Anel', 'Selo', 'Alianca', 'Elo'],
}

const AFFIXES = ['Runico', 'Vital', 'Veloz', 'Feroz']

export function randomAffix(seed: number) {
  return AFFIXES[seed % AFFIXES.length]
}

export const SKILL_NODES: SkillNodeDefinition[] = ALL_HERO_IDS.flatMap((heroId) => [
  {
    id: `${heroId}-power-1`,
    heroId,
    name: 'Forca',
    tier: 0,
    maxPoints: 3,
    bonusAttack: 2,
  },
  {
    id: `${heroId}-guard-1`,
    heroId,
    name: 'Postura',
    tier: 0,
    maxPoints: 3,
    bonusDefense: 1,
    bonusHp: 8,
  },
  {
    id: `${heroId}-power-2`,
    heroId,
    name: 'Maestria',
    tier: 10,
    maxPoints: 5,
    bonusAttack: 4,
  },
])

export const SIGIL_NODES: SigilNodeDefinition[] = [
  { id: 'hero-slot', category: 'hero', name: 'Formacao', description: '+1 slot de heroi', maxLevel: 6, baseCost: 80 },
  { id: 'auto-chest', category: 'chest', name: 'Bau automatico', description: 'Acelera baus', maxLevel: 1, baseCost: 340 },
  { id: 'offline-cap', category: 'offline', name: 'Memoria offline', description: '+20 min offline', maxLevel: 8, baseCost: 120 },
  { id: 'gold-1', category: 'gold', name: 'Ouro I', description: '+5% ouro', maxLevel: 5, baseCost: 90 },
  { id: 'gold-2', category: 'gold', name: 'Ouro II', description: '+10% ouro', maxLevel: 5, baseCost: 180 },
  { id: 'exp-1', category: 'exp', name: 'EXP I', description: '+5% EXP', maxLevel: 5, baseCost: 100 },
  { id: 'exp-2', category: 'exp', name: 'EXP II', description: '+10% EXP', maxLevel: 5, baseCost: 200 },
  { id: 'chest-1', category: 'chest', name: 'Bau I', description: '+8% progresso bau', maxLevel: 5, baseCost: 110 },
  { id: 'chest-2', category: 'chest', name: 'Bau II', description: '+15% progresso bau', maxLevel: 5, baseCost: 220 },
  { id: 'combat-1', category: 'combat', name: 'Golpe', description: '+3 ataque party', maxLevel: 5, baseCost: 130 },
  { id: 'combat-2', category: 'combat', name: 'Armadura', description: '+2 defesa party', maxLevel: 5, baseCost: 150 },
]

export const CHESTS: ChestDefinition[] = [
  { id: 'field', name: 'Bau de Campo', minAct: 1, minZone: 1, weights: { common: 50, uncommon: 30, rare: 15, epic: 5 } },
  { id: 'elite', name: 'Bau Elite', minAct: 1, minZone: 5, weights: { uncommon: 40, rare: 35, epic: 20, mythic: 5 } },
  { id: 'boss', name: 'Bau de Chefe', minAct: 1, minZone: 1, weights: { rare: 30, epic: 40, mythic: 25, relic: 5 } },
  { id: 'vault', name: 'Cofre Antigo', minAct: 2, minZone: 8, weights: { epic: 35, mythic: 35, relic: 20, astral: 10 } },
  { id: 'astral', name: 'Bau Astral', minAct: 3, minZone: 10, weights: { mythic: 30, relic: 35, astral: 25, cosmic: 10 } },
]

export const PETS: PetDefinition[] = [
  { id: 'bat', name: 'Morceguinho', monsterId: 'cinder_bat', killsRequired: 50, goldBonus: 0.1, expBonus: 0.15, chestBonus: 0.1 },
  { id: 'slime', name: 'Gosma', monsterId: 'mossling', killsRequired: 50, goldBonus: 0.08, expBonus: 0.1, chestBonus: 0.15 },
  { id: 'golem', name: 'Mini Golem', monsterId: 'old_golem', killsRequired: 30, goldBonus: 0.15, expBonus: 0.08, chestBonus: 0.05 },
]

export const ACHIEVEMENT_DEFS = [
  { id: 'first-blood', name: 'Primeira Vitoria', check: (s: { zone: { kills: number } }) => s.zone.kills >= 1 },
  { id: 'act-2', name: 'Ato 2', check: (s: { zone: { act: number } }) => s.zone.act >= 2 },
  { id: 'rich', name: 'Bolso Cheio', check: (s: { gold: number }) => s.gold >= 1000 },
  { id: 'full-party', name: 'Escudra Completa', check: (s: { unlocks: { heroSlots: number } }) => s.unlocks.heroSlots >= 6 },
] as const
