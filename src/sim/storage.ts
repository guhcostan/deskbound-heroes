import { applyOfflineProgress, createInitialState } from './engine'
import type { GameState } from './types'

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

function migrateGame(state: GameState): GameState {
  return {
    ...state,
    events: state.events ?? [],
    monsters: state.monsters.map((monster, index) => ({
      ...monster,
      instanceId: monster.instanceId ?? `loaded-monster-${Date.now()}-${index}`,
    })),
  }
}
