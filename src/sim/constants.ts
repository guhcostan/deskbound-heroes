export const ACTS = 3
export const ZONES_PER_ACT = 14
export const MAX_HERO_SLOTS = 6

export const DIFFICULTIES = ['normal', 'heroic', 'nightmare', 'hell', 'torment'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  normal: 'Normal',
  heroic: 'Heroic',
  nightmare: 'Nightmare',
  hell: 'Hell',
  torment: 'Torment',
}

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  normal: 1,
  heroic: 1.7,
  nightmare: 2.4,
  hell: 3.2,
  torment: 4.5,
}
