import type { HeroDefinition, MonsterDefinition, Rarity, Slot } from './types'

export const HEROES: Record<string, HeroDefinition> = {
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
}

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
