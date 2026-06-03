import { ALL_HERO_IDS } from './content'
import { applyOfflineProgress, createInitialState } from './engine'
import type { GameState, HeroClass } from './types'

const SAVE_KEY = 'deskbound-heroes-save-v1'

export function loadGame(): GameState {
  const raw = localStorage.getItem(SAVE_KEY)
  if (!raw) return createInitialState()

  try {
    const parsed = JSON.parse(raw) as GameState
    if (parsed.version !== 1) return createInitialState()
    return applyOfflineProgress(migrateGame(parsed))
  } catch {
    return createInitialState()
  }
}

export function saveGame(state: GameState) {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, now: Date.now() }))
}

export function resetGame() {
  localStorage.removeItem(SAVE_KEY)
  return createInitialState()
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2)
}

export function importSaveJson(raw: string): GameState {
  const parsed = JSON.parse(raw) as GameState
  if (parsed.version !== 1) throw new Error('Versao de save invalida')
  const migrated = migrateGame(parsed)
  saveGame(migrated)
  return applyOfflineProgress(migrated)
}

function migrateGame(state: GameState): GameState {
  const equipped = {} as GameState['equipped']
  for (const id of ALL_HERO_IDS) {
    equipped[id] = state.equipped?.[id as HeroClass] ?? {}
  }

  const heroes = ALL_HERO_IDS.map((id) => {
    const existing = state.heroes?.find((h) => h.id === id)
    if (existing) return { ...existing, skillPoints: existing.skillPoints ?? 0 }
    return createInitialState().heroes.find((h) => h.id === id)!
  })

  return {
    ...state,
    heroes,
    equipped,
    formation: state.formation?.length ? state.formation : ['guardian'],
    skillRanks: state.skillRanks ?? {},
    sigilRanks: state.sigilRanks ?? {},
    monsterKills: state.monsterKills ?? {},
    petsUnlocked: state.petsUnlocked ?? [],
    achievements: state.achievements ?? [],
    unlocks: {
      autoOpenChest: state.unlocks?.autoOpenChest ?? false,
      offlineMinutes: state.unlocks?.offlineMinutes ?? 20,
      heroSlots: state.unlocks?.heroSlots ?? 1,
    },
    zone: {
      act: state.zone?.act ?? 1,
      zone: Math.min(state.zone?.zone ?? 1, 14),
      difficulty: state.zone?.difficulty ?? 'normal',
      kills: state.zone?.kills ?? 0,
    },
    events: state.events ?? [],
    monsters: state.monsters.map((monster, index) => ({
      ...monster,
      instanceId: monster.instanceId ?? `loaded-monster-${Date.now()}-${index}`,
    })),
  }
}
