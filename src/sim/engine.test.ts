import { describe, expect, it } from 'vitest'
import {
  buySigilNode,
  buySkillPoint,
  challengeBoss,
  createInitialState,
  equipBestItems,
  equipItem,
  meltLowRarity,
  setDifficulty,
  setFormation,
  setPortalStage,
  tick,
  transmuteRarity,
} from './engine'

describe('idle simulation', () => {
  it('generates combat rewards over time', () => {
    let state = createInitialState(0)

    for (let index = 0; index < 120; index += 1) {
      state = tick(state, 1000)
    }

    expect(state.gold).toBeGreaterThan(0)
    expect(state.inventory.length).toBeGreaterThan(0)
    expect(state.zone.zone).toBeGreaterThanOrEqual(1)
  })

  it('unlocks party slots without paid gates', () => {
    let state = createInitialState(0)
    state.gold = 230

    state = tick(state, 250)

    expect(state.unlocks.heroSlots).toBeGreaterThanOrEqual(2)
  })

  it('equips better items and melts low rarity items into gold', () => {
    let state = createInitialState(0)
    state.inventory.push({
      id: 'test-sword',
      name: 'Lamina RARE',
      slot: 'weapon',
      rarity: 'rare',
      level: 2,
      power: 20,
      value: 30,
    })

    state = equipBestItems(state, 'guardian')

    expect(state.equipped.guardian.weapon?.id).toBe('test-sword')
    expect(state.inventory).toHaveLength(0)

    state.inventory.push({
      id: 'test-boots',
      name: 'Botas COMMON',
      slot: 'boots',
      rarity: 'common',
      level: 1,
      power: 4,
      value: 12,
    })

    state = meltLowRarity(state)

    expect(state.gold).toBe(12)
    expect(state.inventory).toHaveLength(0)
  })

  it('equips a single inventory item on the selected hero', () => {
    let state = createInitialState()
    state.inventory.push({
      id: 'test-helm',
      name: 'Elmo RARE',
      slot: 'helm',
      rarity: 'rare',
      level: 2,
      power: 12,
      value: 20,
    })
    state = equipItem(state, 'guardian', 'test-helm')
    expect(state.equipped.guardian.helm?.id).toBe('test-helm')
    expect(state.inventory.some((item) => item.id === 'test-helm')).toBe(false)
  })

  it('transmutes nine matching items into the next rarity', () => {
    let state = createInitialState(0)
    state.inventory = Array.from({ length: 9 }, (_, index) => ({
      id: `common-${index}`,
      name: `Item ${index}`,
      slot: 'ring',
      rarity: 'common',
      level: 1,
      power: 2,
      value: 2,
    }))

    state = transmuteRarity(state, 'common')

    expect(state.inventory).toHaveLength(1)
    expect(state.inventory[0]?.rarity).toBe('uncommon')
  })

  it('routes portal stages and nightmare difficulty', () => {
    let state = createInitialState(0)

    state = setPortalStage(state, 2, 4)
    state = setDifficulty(state, 'nightmare')

    expect(state.zone.act).toBe(2)
    expect(state.zone.zone).toBe(4)
    expect(state.zone.difficulty).toBe('nightmare')
    expect(state.monsters[0]?.maxHp).toBeGreaterThan(52)
  })

  it('spawns boss encounters and buys sigil upgrades with earned gold', () => {
    let state = createInitialState(0)

    state = challengeBoss(state)

    expect(state.monsters[0]?.isBoss).toBe(true)

    state.gold = 500
    state = buySigilNode(state, 'hero-slot')
    state = buySigilNode(state, 'auto-chest')

    expect(state.unlocks.heroSlots).toBe(2)
    expect(state.unlocks.autoOpenChest).toBe(true)
  })

  it('updates formation order', () => {
    let state = createInitialState(0)
    state.heroes.forEach((h) => {
      if (h.id === 'guardian' || h.id === 'sharpshot') h.unlocked = true
    })
    state.unlocks.heroSlots = 2
    state = setFormation(state, ['sharpshot', 'guardian'])
    expect(state.formation[0]).toBe('sharpshot')
  })

  it('spends skill points on hero nodes', () => {
    let state = createInitialState(0)
    state.heroes.find((h) => h.id === 'guardian')!.skillPoints = 2
    state = buySkillPoint(state, 'guardian', 'guardian-power-1')
    expect(state.skillRanks.guardian?.['guardian-power-1']).toBe(1)
    expect(state.heroes.find((h) => h.id === 'guardian')!.skillPoints).toBe(1)
  })
})
