import { HEROES, ITEM_NAMES, MONSTERS, RARITIES } from './content'
import { createRng, pick } from './rng'
import type {
  GameState,
  HeroClass,
  HeroState,
  ItemDefinition,
  MonsterState,
  Rarity,
  Slot,
} from './types'

const SAVE_VERSION = 1
const MAX_LOG_LINES = 7
const ACTS = 3
const ZONES_PER_ACT = 6
const SLOTS: Slot[] = ['weapon', 'helm', 'armor', 'boots', 'charm', 'ring']
export type SigilUpgrade = 'hero-slot' | 'auto-chest' | 'offline-cap'

export function createInitialState(now = Date.now()): GameState {
  const heroes: HeroState[] = [
    createHero('guardian', true),
    createHero('sharpshot', false),
    createHero('oracle', false),
  ]

  return {
    version: SAVE_VERSION,
    now,
    gold: 0,
    chestProgress: 0,
    nextItemId: 1,
    heroes,
    monsters: [createMonster(0, { act: 1, zone: 1, difficulty: 'normal', kills: 0 })],
    inventory: [],
    equipped: {
      guardian: {},
      sharpshot: {},
      oracle: {},
    },
    zone: {
      act: 1,
      zone: 1,
      difficulty: 'normal',
      kills: 0,
    },
    unlocks: {
      autoOpenChest: false,
      offlineMinutes: 20,
      heroSlots: 1,
    },
    events: [],
    log: ['A patrulha começou no canto da sua mesa.'],
  }
}

export function tick(state: GameState, deltaMs: number): GameState {
  const next = cloneState(state)
  next.events = []
  const dt = Math.min(deltaMs, 5000) / 1000
  next.now += deltaMs
  next.chestProgress += dt * (next.unlocks.autoOpenChest ? 1.35 : 0.85)

  ensureMonsters(next)
  updateHeroes(next, dt)
  updateMonsters(next, dt)
  collectDeadMonsters(next)

  if (next.chestProgress >= 12) {
    next.chestProgress = 0
    awardItem(next, 'Baú aberto')
  }

  unlockProgress(next)
  return next
}

export function applyOfflineProgress(state: GameState, now = Date.now()): GameState {
  const elapsedMs = Math.max(0, now - state.now)
  const cappedMs = Math.min(elapsedMs, state.unlocks.offlineMinutes * 60_000)
  const steps = Math.floor(cappedMs / 2000)
  let next = { ...state, now: state.now }

  for (let index = 0; index < steps; index += 1) {
    next = tick(next, 2000)
  }

  next.now = now
  if (steps > 0) {
    addLog(next, `Retorno offline: ${Math.round(cappedMs / 60000)} min convertidos.`)
  }

  return next
}

export function equipItem(state: GameState, heroId: HeroClass, itemId: string): GameState {
  const next = cloneState(state)
  const item = next.inventory.find((candidate) => candidate.id === itemId)
  if (!item) return next

  const heroEquipment = next.equipped[heroId]
  const previous = heroEquipment[item.slot]
  heroEquipment[item.slot] = item
  next.inventory = next.inventory.filter((candidate) => candidate.id !== itemId)
  if (previous) {
    next.inventory.push(previous)
  }
  addLog(next, `${item.name} equipado em ${HEROES[heroId].name}.`)
  return next
}

export function equipBestItems(state: GameState, heroId: HeroClass): GameState {
  const next = cloneState(state)
  const heroEquipment = next.equipped[heroId]

  for (const slot of SLOTS) {
    const current = heroEquipment[slot]
    const best = next.inventory
      .filter((item) => item.slot === slot)
      .sort((a, b) => scoreItem(b) - scoreItem(a))[0]

    if (best && (!current || scoreItem(best) > scoreItem(current))) {
      heroEquipment[slot] = best
      next.inventory = next.inventory.filter((item) => item.id !== best.id)
      if (current) {
        next.inventory.push(current)
      }
      addLog(next, `${best.name} equipado em ${HEROES[heroId].name}.`)
    }
  }

  return next
}

export function meltLowRarity(state: GameState): GameState {
  const next = cloneState(state)
  const keep = new Set<Rarity>(['epic', 'mythic', 'relic', 'astral', 'cosmic'])
  const melted = next.inventory.filter((item) => !keep.has(item.rarity))
  next.inventory = next.inventory.filter((item) => keep.has(item.rarity))
  const value = melted.reduce((sum, item) => sum + item.value, 0)
  next.gold += value

  if (melted.length > 0) {
    addLog(next, `${melted.length} itens fundidos por ${value} ouro.`)
  }

  return next
}

export function transmuteRarity(state: GameState, rarity: Rarity): GameState {
  const next = cloneState(state)
  const index = RARITIES.indexOf(rarity)
  const targets = next.inventory.filter((item) => item.rarity === rarity)

  if (index < 0 || index >= RARITIES.length - 1 || targets.length < 9) {
    addLog(next, 'Transmutacao precisa de 9 itens da mesma raridade.')
    return next
  }

  const consumed = targets.slice(0, 9)
  next.inventory = next.inventory.filter((item) => !consumed.some((used) => used.id === item.id))
  awardItem(next, 'Transmutacao', RARITIES[index + 1])
  return next
}

export function setPortalStage(state: GameState, act: number, zone: number): GameState {
  const next = cloneState(state)
  const targetAct = clamp(Math.round(act), 1, ACTS)
  const targetZone = clamp(Math.round(zone), 1, ZONES_PER_ACT)

  next.zone = {
    ...next.zone,
    act: targetAct,
    zone: targetZone,
    kills: 0,
  }
  next.monsters = [createMonster(next.nextItemId, next.zone)]
  next.chestProgress = Math.min(next.chestProgress, 10)
  addLog(next, `Portal aberto em Ato ${targetAct}, zona ${targetZone}.`)
  return next
}

export function setDifficulty(state: GameState, difficulty: GameState['zone']['difficulty']): GameState {
  const next = cloneState(state)
  next.zone = {
    ...next.zone,
    difficulty,
    kills: 0,
  }
  next.monsters = [createMonster(next.nextItemId, next.zone)]
  addLog(next, `Dificuldade ${difficulty} selecionada.`)
  return next
}

export function challengeBoss(state: GameState): GameState {
  const next = cloneState(state)
  next.monsters = [createBossMonster(next)]
  next.zone.kills = 0
  addLog(next, `Chefe do Ato ${next.zone.act}-${next.zone.zone} entrou no campo.`)
  return next
}

export function buySigilUpgrade(state: GameState, upgrade: SigilUpgrade): GameState {
  const next = cloneState(state)
  const price = sigilUpgradeCost(next, upgrade)

  if (price === 0) {
    addLog(next, 'Esse sigil ja esta ativo.')
    return next
  }

  if (next.gold < price) {
    addLog(next, `Sigil precisa de ${price} ouro.`)
    return next
  }

  next.gold -= price
  if (upgrade === 'hero-slot') {
    next.unlocks.heroSlots = Math.min(3, next.unlocks.heroSlots + 1)
    const hero = next.heroes.find((candidate) => !candidate.unlocked)
    if (hero) hero.unlocked = true
    addLog(next, 'Sigil de formacao liberou mais um heroi.')
  }

  if (upgrade === 'auto-chest') {
    next.unlocks.autoOpenChest = true
    addLog(next, 'Sigil de bau automatico ativado.')
  }

  if (upgrade === 'offline-cap') {
    next.unlocks.offlineMinutes = Math.min(180, next.unlocks.offlineMinutes + 20)
    addLog(next, `Sigil offline aumentado para ${next.unlocks.offlineMinutes} min.`)
  }

  return next
}

export function sigilUpgradeCost(state: GameState, upgrade: SigilUpgrade): number {
  if (upgrade === 'hero-slot') {
    return state.unlocks.heroSlots >= 3 ? 0 : state.unlocks.heroSlots === 1 ? 80 : 220
  }

  if (upgrade === 'auto-chest') {
    return state.unlocks.autoOpenChest ? 0 : 340
  }

  if (upgrade === 'offline-cap') {
    return state.unlocks.offlineMinutes >= 180 ? 0 : 120 + state.unlocks.offlineMinutes * 4
  }

  return 0
}

function createHero(id: HeroClass, unlocked: boolean): HeroState {
  const definition = HEROES[id]
  return {
    id,
    level: 1,
    xp: 0,
    hp: definition.maxHp,
    skillCooldown: definition.skill.cooldown,
    attackTimer: definition.attackSpeed,
    unlocked,
  }
}

function pickMonsterForZone(zone: GameState['zone'], random: () => number): (typeof MONSTERS)[number] {
  const tier = (zone.act - 1) * 6 + zone.zone
  if (tier <= 3) return pick(MONSTERS.slice(0, 2), random)
  if (tier <= 8) return pick(MONSTERS.slice(0, 3), random)
  return pick(MONSTERS, random)
}

function createMonster(seedOffset: number, zone: GameState['zone']): MonsterState {
  const random = createRng(Date.now() + seedOffset)
  const definition = pickMonsterForZone(zone, random)
  const scale = zoneScale(zone)

  return {
    instanceId: `monster-${Date.now()}-${seedOffset}-${Math.floor(random() * 100000)}`,
    id: definition.id,
    name: definition.name,
    hp: Math.round(definition.maxHp * scale),
    maxHp: Math.round(definition.maxHp * scale),
    attack: Math.round(definition.attack * scale),
    attackTimer: 1.8,
  }
}

function createBossMonster(state: GameState): MonsterState {
  const base = createMonster(state.nextItemId + 9000, state.zone)
  return {
    ...base,
    instanceId: `boss-${state.now}-${state.zone.act}-${state.zone.zone}`,
    id: `${base.id}_boss`,
    name: `Capitao ${base.name}`,
    hp: Math.round(base.maxHp * 3.4),
    maxHp: Math.round(base.maxHp * 3.4),
    attack: Math.round(base.attack * 1.8),
    attackTimer: 1.4,
    isBoss: true,
  }
}

function ensureMonsters(state: GameState) {
  while (state.monsters.length < Math.min(2, state.zone.zone)) {
    state.monsters.push(createMonster(state.nextItemId + state.monsters.length, state.zone))
  }
}

function updateHeroes(state: GameState, dt: number) {
  const monster = state.monsters[0]
  if (!monster) return

  for (const hero of activeHeroes(state)) {
    const definition = HEROES[hero.id]
    hero.attackTimer -= dt
    hero.skillCooldown -= dt

    if (hero.attackTimer <= 0) {
      hero.attackTimer += definition.attackSpeed
      const damage = Math.max(1, getHeroAttack(state, hero.id))
      monster.hp -= damage
      state.events.push({
        type: 'hero-attack',
        at: state.now,
        heroId: hero.id,
        targetInstanceId: monster.instanceId,
        damage,
        attackKind: hero.id === 'sharpshot' ? 'arrow' : 'melee',
      })
    }

    if (hero.skillCooldown <= 0) {
      hero.skillCooldown += definition.skill.cooldown
      if (definition.skill.kind === 'heal') {
        const target = activeHeroes(state).sort((a, b) => a.hp - b.hp)[0]
        target.hp = Math.min(HEROES[target.id].maxHp, target.hp + definition.skill.power)
        state.events.push({
          type: 'hero-skill',
          at: state.now,
          heroId: hero.id,
          amount: definition.skill.power,
          skillKind: definition.skill.kind,
        })
      } else {
        const damage = definition.skill.power + Math.floor(getHeroAttack(state, hero.id) * 0.4)
        monster.hp -= damage
        state.events.push({
          type: 'hero-skill',
          at: state.now,
          heroId: hero.id,
          targetInstanceId: monster.instanceId,
          amount: damage,
          skillKind: definition.skill.kind,
        })
      }
    }
  }
}

function updateMonsters(state: GameState, dt: number) {
  const target = activeHeroes(state).find((hero) => hero.hp > 0)
  if (!target) return

  for (const monster of state.monsters) {
    monster.attackTimer -= dt
    if (monster.attackTimer <= 0) {
      monster.attackTimer += 1.8
      const defense = HEROES[target.id].defense + getHeroDefense(state, target.id)
      const damage = Math.max(1, monster.attack - defense)
      target.hp = Math.max(1, target.hp - damage)
      state.events.push({
        type: 'monster-attack',
        at: state.now,
        monsterInstanceId: monster.instanceId,
        targetHeroId: target.id,
        damage,
      })
    }
  }
}

function collectDeadMonsters(state: GameState) {
  const defeated = state.monsters.filter((monster) => monster.hp <= 0)
  if (defeated.length === 0) return

  state.monsters = state.monsters.filter((monster) => monster.hp > 0)
  for (const monster of defeated) {
    state.events.push({
      type: 'monster-defeated',
      at: state.now,
      monsterInstanceId: monster.instanceId,
      monsterName: monster.name,
    })
    state.zone.kills += 1
    state.gold += Math.round((6 + state.zone.zone * 2 + state.zone.act * 5) * difficultyReward(state))
    grantXp(state, Math.round((8 + state.zone.zone * 1.8 + state.zone.act * 4) * difficultyReward(state)))
    if (monster.isBoss) {
      state.gold += 42 * state.zone.act
      awardItem(state, monster.name, state.zone.difficulty === 'heroic' ? 'epic' : 'rare')
      advancePortal(state)
      addLog(state, `${monster.name} derrotado. Portal estabilizado.`)
    } else if (state.zone.kills % 3 === 0) {
      awardItem(state, monster.name)
    }
  }

  if (state.zone.kills >= state.zone.zone * 4) {
    advancePortal(state)
  }
}

function advancePortal(state: GameState) {
  state.zone.kills = 0
  if (state.zone.zone < ZONES_PER_ACT) {
    state.zone.zone += 1
    addLog(state, `Zona ${state.zone.act}-${state.zone.zone} desbloqueada.`)
    return
  }

  if (state.zone.act < ACTS) {
    state.zone.act += 1
    state.zone.zone = 1
    addLog(state, `Ato ${state.zone.act} desbloqueado.`)
    return
  }

  addLog(state, 'Ultima fronteira mantida. Continue farmando equipamentos.')
}

function grantXp(state: GameState, amount: number) {
  for (const hero of activeHeroes(state)) {
    hero.xp += amount
    const needed = hero.level * 80
    if (hero.xp >= needed) {
      hero.xp -= needed
      hero.level += 1
      hero.hp = HEROES[hero.id].maxHp
      addLog(state, `${HEROES[hero.id].name} chegou ao nivel ${hero.level}.`)
    }
  }
}

function awardItem(state: GameState, source: string, forcedRarity?: Rarity) {
  const random = createRng(state.nextItemId * 1009 + state.zone.zone * 17)
  const slot = pick(SLOTS, random)
  const rarity = forcedRarity ?? rollRarity(random)
  const level = Math.max(1, state.zone.zone + Math.floor(random() * 3))
  const baseName = pick(ITEM_NAMES[slot], random)
  const rarityIndex = RARITIES.indexOf(rarity)
  const item: ItemDefinition = {
    id: `item-${state.nextItemId}`,
    name: `${baseName} ${rarity.toUpperCase()}`,
    slot,
    rarity,
    level,
    power: Math.round((level * 3 + 4) * (1 + rarityIndex * 0.35)),
    value: Math.round((level * 7 + 12) * (1 + rarityIndex * 0.55)),
  }

  state.nextItemId += 1
  state.inventory.unshift(item)
  state.inventory = state.inventory.slice(0, 60)
  state.events.push({
    type: 'item-drop',
    at: state.now,
    item,
  })
  addLog(state, `${source}: ${item.name}.`)
}

function rollRarity(random: () => number): Rarity {
  const roll = random()
  if (roll > 0.997) return 'cosmic'
  if (roll > 0.99) return 'astral'
  if (roll > 0.965) return 'relic'
  if (roll > 0.91) return 'mythic'
  if (roll > 0.8) return 'epic'
  if (roll > 0.6) return 'rare'
  if (roll > 0.35) return 'uncommon'
  return 'common'
}

function unlockProgress(state: GameState) {
  if (state.gold >= 80 && state.unlocks.heroSlots < 2) {
    state.unlocks.heroSlots = 2
    state.heroes.find((hero) => hero.id === 'sharpshot')!.unlocked = true
    addLog(state, 'Segundo heroi entrou na formacao.')
  }

  if (state.gold >= 220 && state.unlocks.heroSlots < 3) {
    state.unlocks.heroSlots = 3
    state.heroes.find((hero) => hero.id === 'oracle')!.unlocked = true
    addLog(state, 'Terceiro heroi entrou na formacao.')
  }

  if (state.gold >= 340 && !state.unlocks.autoOpenChest) {
    state.unlocks.autoOpenChest = true
    addLog(state, 'Auto-bau liberado no Sigil Board.')
  }
}

function zoneScale(zone: GameState['zone']) {
  const difficulty = zone.difficulty === 'heroic' ? 0.55 : 0
  return 1 + zone.zone * 0.08 + (zone.act - 1) * 0.36 + difficulty
}

function difficultyReward(state: GameState) {
  return state.zone.difficulty === 'heroic' ? 1.7 : 1
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function activeHeroes(state: GameState) {
  return state.heroes.filter((hero) => hero.unlocked).slice(0, state.unlocks.heroSlots)
}

function getHeroAttack(state: GameState, heroId: HeroClass) {
  const equipmentPower = Object.values(state.equipped[heroId]).reduce(
    (sum, item) => sum + (item?.slot === 'weapon' || item?.slot === 'ring' ? item.power : 0),
    0,
  )
  return HEROES[heroId].attack + equipmentPower
}

function getHeroDefense(state: GameState, heroId: HeroClass) {
  return Object.values(state.equipped[heroId]).reduce(
    (sum, item) => sum + (item && item.slot !== 'weapon' && item.slot !== 'ring' ? item.power : 0),
    0,
  )
}

function scoreItem(item: ItemDefinition) {
  return item.power + RARITIES.indexOf(item.rarity) * 8 + item.level
}

function addLog(state: GameState, message: string) {
  state.log = [message, ...state.log].slice(0, MAX_LOG_LINES)
}

function cloneState(state: GameState): GameState {
  return structuredClone(state)
}
