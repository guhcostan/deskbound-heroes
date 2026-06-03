import Phaser from 'phaser'
import { ASSETS, environmentForAct, vfxRegion } from '../assets/catalog'
import { HEROES, RARITY_COLORS } from '../sim/content'
import { activeHeroes } from '../sim/engine'
import type { CombatEvent, GameState, HeroClass, HeroState, MonsterState } from '../sim/types'

type VisualFx =
  | {
      id: string
      kind: 'arrow' | 'orb'
      startedAt: number
      duration: number
      from: Phaser.Math.Vector2
      to: Phaser.Math.Vector2
      color: number
    }
  | {
      id: string
      kind: 'slash' | 'claw' | 'heal' | 'poof' | 'drop'
      startedAt: number
      duration: number
      at: Phaser.Math.Vector2
      color: number
    }

export class TinyRpgScene extends Phaser.Scene {
  private readonly getState: () => GameState
  private worldLayer?: Phaser.GameObjects.Graphics
  private readonly heroSprites = new Map<HeroState['id'], Phaser.GameObjects.Sprite>()
  private readonly monsterSprites = new Map<string, Phaser.GameObjects.Sprite>()
  private readonly hitFlashUntil = new Map<string, number>()
  private readonly lastHeroHp = new Map<string, number>()
  private readonly lastMonsterHp = new Map<string, number>()
  private readonly seenEvents = new Set<string>()
  private readonly effects: VisualFx[] = []
  private readonly vfxSpritePool = new Map<string, Phaser.GameObjects.Sprite>()
  private battleBg?: Phaser.GameObjects.Image
  private chestGlow?: Phaser.GameObjects.Sprite
  private lastAct = 0
  private reducedMotion = false

  private static readonly VFX_COLUMNS = 24

  constructor(getState: () => GameState) {
    super('tiny-rpg')
    this.getState = getState
  }

  preload() {
    const frameConfig = { frameWidth: 96, frameHeight: 96 }
    this.load.spritesheet('guardian-idle', '/assets/sprites/guardian-idle.png', frameConfig)
    this.load.spritesheet('guardian-attack', '/assets/sprites/guardian-attack.png', frameConfig)
    this.load.spritesheet('sharpshot-idle', '/assets/sprites/sharpshot-idle.png', frameConfig)
    this.load.spritesheet('sharpshot-attack', '/assets/sprites/sharpshot-attack.png', frameConfig)
    this.load.spritesheet('oracle-idle', '/assets/sprites/oracle-idle.png', frameConfig)
    this.load.spritesheet('oracle-cast', '/assets/sprites/oracle-cast.png', frameConfig)
    this.load.spritesheet('slime-idle', '/assets/sprites/slime-idle.png', frameConfig)
    this.load.spritesheet('slime-attack', '/assets/sprites/slime-attack.png', frameConfig)
    this.load.spritesheet('boar-idle', '/assets/sprites/boar-idle.png', frameConfig)
    this.load.spritesheet('boar-charge', '/assets/sprites/boar-charge.png', frameConfig)
    this.load.spritesheet('goblin-idle', '/assets/sprites/goblin-idle.png', frameConfig)
    this.load.spritesheet('goblin-slash', '/assets/sprites/goblin-slash.png', frameConfig)
    this.load.spritesheet('brawler-idle', '/assets/sprites/brawler-idle.png', frameConfig)
    this.load.spritesheet('brawler-attack', '/assets/sprites/brawler-attack.png', frameConfig)
    this.load.spritesheet('mystic-idle', '/assets/sprites/mystic-idle.png', frameConfig)
    this.load.spritesheet('mystic-cast', '/assets/sprites/mystic-cast.png', frameConfig)
    this.load.spritesheet('sentinel-idle', '/assets/sprites/sentinel-idle.png', frameConfig)
    this.load.spritesheet('sentinel-attack', '/assets/sprites/sentinel-attack.png', frameConfig)
    this.load.image('battle-environment', ASSETS.atlases.environment)
    this.load.spritesheet('vfx-atlas', ASSETS.atlases.vfx, { frameWidth: 64, frameHeight: 64 })
  }

  create() {
    this.reducedMotion = document.documentElement.classList.contains('reduced-motion')
    this.cameras.main.setBackgroundColor('#162b2c')
    this.battleBg = this.add.image(360, 90, 'battle-environment').setDepth(0)
    this.applyActBackground(1)
    this.worldLayer = this.add.graphics().setDepth(1)
    this.createSpriteAnimations()
  }

  update() {
    if (!this.worldLayer) return
    this.drawWorld(this.getState())
  }

  private applyActBackground(act: number) {
    if (!this.battleBg) return
    const region = environmentForAct(act)
    this.battleBg.setCrop(region.x, region.y, region.w, region.h)
    this.battleBg.setDisplaySize(720, 180)
    this.lastAct = act
  }

  private drawWorld(state: GameState) {
    const layer = this.worldLayer!
    if (state.zone.act !== this.lastAct) this.applyActBackground(state.zone.act)
    this.syncEvents(state)
    this.trackHitFlashes(state)
    layer.clear()
    this.drawBackground(layer)
    this.hideActorSprites()

    activeHeroes(state).forEach((hero, index) => this.drawHero(layer, hero, 214 + index * 36, 462))

    state.monsters.forEach((monster, index) => this.drawMonster(layer, monster, 462 + index * 48))
    this.drawEffects(layer)
    this.drawChest(layer, 618, state.chestProgress / 12)
  }

  private drawBackground(layer: Phaser.GameObjects.Graphics) {
    if (!this.textures.exists('battle-environment')) {
      layer.fillStyle(0x6bbf90, 1)
      layer.fillRect(0, 0, 720, 180)
    }
    layer.fillStyle(0x20352f, 0.55)
    layer.fillRect(0, 144, 720, 36)
    layer.fillStyle(0x74c365, 0.35)
    layer.fillRect(182, 136, 456, 10)
  }

  private drawHero(
    layer: Phaser.GameObjects.Graphics,
    hero: HeroState,
    x: number,
    targetX: number,
  ) {
    const definition = HEROES[hero.id]
    const colors: Record<HeroClass, number> = {
      guardian: 0xd84747,
      sharpshot: 0xe8bd54,
      oracle: 0x9168e8,
      brawler: 0xc24142,
      mystic: 0x8360d4,
      sentinel: 0xe0a447,
    }
    const now = this.time.now
    const attackPulse = recentPulse(definition.attackSpeed, hero.attackTimer, 0.22)
    const skillPulse = recentPulse(definition.skill.cooldown, hero.skillCooldown, 0.38)
    const walkCycle = Math.sin(now / 85 + x)
    const bob = Math.sin(now / 220 + x) * 2
    const lunge = hero.id === 'guardian' ? attackPulse * 14 : attackPulse * 3
    const drawX = x + lunge
    const y = 126 + bob

    layer.fillStyle(0x101417, 1)
    layer.fillEllipse(drawX, 143, 28 + attackPulse * 6, 7)
    const usingSprite = this.drawHeroSprite(hero, drawX, 148, attackPulse, skillPulse)

    if (!usingSprite) {
      layer.fillStyle(colors[hero.id], 1)
      layer.fillRect(drawX - 9, y - 25, 18, 24)
      layer.fillStyle(0xf2cf9a, 1)
      layer.fillRect(drawX - 7, y - 36, 14, 13)
      layer.fillStyle(0x26212a, 1)
      layer.fillRect(drawX - 10, y - 18, 5, 15 + walkCycle)
      layer.fillRect(drawX + 5, y - 18, 5, 15 - walkCycle)
      layer.fillStyle(0xffffff, 1)
      layer.fillRect(drawX - 4, y - 31, 2, 2)
      layer.fillRect(drawX + 3, y - 31, 2, 2)
      this.drawHeroWeapon(layer, hero.id, drawX, y, attackPulse, skillPulse, targetX)
    }

    if (this.hitFlashUntil.get(hero.id)! > now) {
      layer.fillStyle(0xffffff, 0.55)
      layer.fillRect(drawX - 24, y - 48, 48, 48)
    }

    const hpRatio = hero.hp / definition.maxHp
    layer.fillStyle(0x20191d, 1)
    layer.fillRect(drawX - 17, y - 46, 34, 5)
    layer.fillStyle(0xff4c5a, 1)
    layer.fillRect(drawX - 16, y - 45, Math.max(1, 32 * hpRatio), 3)
  }

  private drawMonster(layer: Phaser.GameObjects.Graphics, monster: MonsterState, x: number) {
    const now = this.time.now
    const attackPulse = recentPulse(1.8, monster.attackTimer, 0.26)
    const flashKey = monster.instanceId
    const hitPulse = this.hitFlashUntil.get(flashKey)! > now ? 1 : 0
    const charge = attackPulse * 15
    const y = 130 + Math.sin(now / 180 + x) * 3
    const drawX = x - charge + hitPulse * 5
    const monsterColor = getMonsterColor(monster.id)

    layer.fillStyle(0x101417, 1)
    layer.fillEllipse(drawX, 144, 34 + attackPulse * 9, 8)
    const usingSprite = this.drawMonsterSprite(monster, drawX, 148, attackPulse)

    if (!usingSprite) {
      layer.fillStyle(monsterColor, 1)
      layer.fillRect(drawX - 13, y - 25, 26 + attackPulse * 5, 24)
      layer.fillStyle(0x263520, 1)
      layer.fillRect(drawX - 9, y - 31, 18, 9)
      layer.fillStyle(0xffe26a, 1)
      layer.fillRect(drawX - 6, y - 21, 3, 3)
      layer.fillRect(drawX + 4, y - 21, 3, 3)
    }

    if (attackPulse > 0) {
      layer.lineStyle(2, 0xf6df9d, attackPulse)
      layer.lineBetween(drawX - 23, y - 20, drawX - 39, y - 31)
      layer.lineBetween(drawX - 24, y - 12, drawX - 43, y - 10)
    }

    if (hitPulse) {
      layer.fillStyle(0xffffff, 0.65)
      layer.fillRect(drawX - 24, y - 52, 48, 50)
      layer.lineStyle(2, 0xfff4a8, 0.9)
      layer.lineBetween(drawX + 17, y - 33, drawX + 27, y - 43)
      layer.lineBetween(drawX + 21, y - 26, drawX + 34, y - 28)
    }

    layer.fillStyle(0x2d1b20, 1)
    layer.fillRect(drawX - 17, y - 42, 34, 5)
    layer.fillStyle(0xff4c5a, 1)
    layer.fillRect(drawX - 16, y - 41, Math.max(1, 32 * (monster.hp / monster.maxHp)), 3)
  }

  private drawChest(layer: Phaser.GameObjects.Graphics, x: number, progress: number) {
    const useAtlas = this.textures.exists('vfx-atlas') && !this.reducedMotion
    if (useAtlas) {
      if (!this.chestGlow) {
        this.chestGlow = this.add.sprite(x, 118, 'vfx-atlas', this.vfxAtlasFrame('drop-glow', 0)).setDepth(18)
      }
      const frame = Math.min(3, Math.floor(progress * 4))
      this.chestGlow.setPosition(x, 118)
      this.chestGlow.setFrame(this.vfxAtlasFrame('drop-glow', frame))
      this.chestGlow.setAlpha(0.55 + progress * 0.35)
      this.chestGlow.setVisible(true)
    } else {
      this.chestGlow?.setVisible(false)
      layer.fillStyle(0x251b16, 1)
      layer.fillRect(x - 13, 108, 26, 25)
      layer.fillStyle(0x9b5c2a, 1)
      layer.fillRect(x - 11, 111, 22, 20)
      layer.fillStyle(0xe0b84d, 1)
      layer.fillRect(x - 2, 111, 4, 20)
    }

    layer.fillStyle(0x1f1714, 1)
    layer.fillRect(x - 18, 102, 36, 5)
    layer.fillStyle(0x58f2c4, 1)
    layer.fillRect(x - 18, 102, 36 * Math.min(1, progress), 5)

    const state = this.getState()
    const lastItem = state.inventory[0]
    if (lastItem) {
      layer.fillStyle(Number.parseInt(RARITY_COLORS[lastItem.rarity].slice(1), 16), 1)
      layer.fillRect(x + 20, 114, 10, 10)
    }
  }

  private drawHeroWeapon(
    layer: Phaser.GameObjects.Graphics,
    heroId: HeroState['id'],
    x: number,
    y: number,
    attackPulse: number,
    skillPulse: number,
    targetX: number,
  ) {
    if (heroId === 'guardian') {
      layer.fillStyle(0xd8d3c7, 1)
      layer.fillTriangle(x + 7, y - 18, x + 27 + attackPulse * 18, y - 25, x + 11, y - 12)
      if (attackPulse > 0) {
        layer.lineStyle(3, 0xffffff, attackPulse)
        layer.beginPath()
        layer.arc(x + 32, y - 20, 20, -0.8, 0.5)
        layer.strokePath()
      }
      return
    }

    if (heroId === 'sharpshot') {
      layer.lineStyle(2, 0x3b2b1f, 1)
      layer.strokeCircle(x + 12, y - 22, 11)
      if (attackPulse > 0) {
        const t = 1 - attackPulse
        const arrowX = Phaser.Math.Linear(x + 22, targetX - 24, t)
        layer.lineStyle(2, 0xf5dc75, 1)
        layer.lineBetween(arrowX - 9, y - 24, arrowX + 9, y - 24)
        layer.fillStyle(0xf5dc75, 1)
        layer.fillTriangle(arrowX + 10, y - 24, arrowX + 4, y - 28, arrowX + 4, y - 20)
      }
      return
    }

    layer.fillStyle(0x553d83, 1)
    layer.fillRect(x + 8, y - 34, 4, 31)
    layer.fillStyle(0xf875ff, 1)
    layer.fillCircle(x + 10, y - 37, 5 + skillPulse * 3)
    if (skillPulse > 0) {
      layer.lineStyle(2, 0x98ff7a, skillPulse)
      layer.strokeCircle(x + 50, y - 22, 10 + skillPulse * 15)
      layer.lineBetween(x + 50, y - 38, x + 50, y - 26)
      layer.lineBetween(x + 44, y - 32, x + 56, y - 32)
    }
  }

  private drawHeroSprite(
    hero: HeroState,
    x: number,
    y: number,
    attackPulse: number,
    skillPulse: number,
  ) {
    const casterIds = new Set(['oracle', 'mystic'])
    const animationKey = casterIds.has(hero.id)
      ? attackPulse > 0 || skillPulse > 0
        ? `${hero.id === 'mystic' ? 'mystic' : 'oracle'}-cast`
        : `${hero.id}-idle`
      : attackPulse > 0
        ? `${hero.id}-attack`
        : `${hero.id}-idle`

    if (!this.textures.exists(animationKey)) return false

    let sprite = this.heroSprites.get(hero.id)
    if (!sprite) {
      sprite = this.add.sprite(x, y, animationKey)
      sprite.setOrigin(0.5, 1)
      sprite.setScale(0.82)
      sprite.setDepth(10)
      this.heroSprites.set(hero.id, sprite)
    }

    sprite.setVisible(true)
    sprite.setPosition(x, y)
    sprite.setTint(0xffffff)
    sprite.play(animationKey, true)
    return true
  }

  private drawMonsterSprite(monster: MonsterState, x: number, y: number, attackPulse: number) {
    const actorKey = getMonsterActorKey(monster.id)
    const attackAnimation = actorKey === 'boar' ? 'charge' : actorKey === 'goblin' ? 'slash' : 'attack'
    const animationKey = attackPulse > 0 ? `${actorKey}-${attackAnimation}` : `${actorKey}-idle`

    if (!this.textures.exists(animationKey)) return false

    let sprite = this.monsterSprites.get(monster.instanceId)
    if (!sprite) {
      sprite = this.add.sprite(x, y, animationKey)
      sprite.setOrigin(0.5, 1)
      sprite.setScale(actorKey === 'boar' ? 0.76 : 0.72)
      sprite.setDepth(9)
      this.monsterSprites.set(monster.instanceId, sprite)
    }

    sprite.setVisible(true)
    sprite.setPosition(x, y)
    sprite.play(animationKey, true)
    return true
  }

  private hideActorSprites() {
    this.heroSprites.forEach((sprite) => sprite.setVisible(false))
    this.monsterSprites.forEach((sprite) => sprite.setVisible(false))
  }

  private createSpriteAnimations() {
    const definitions = [
      ['guardian-idle', 5],
      ['guardian-attack', 10],
      ['sharpshot-idle', 5],
      ['sharpshot-attack', 10],
      ['oracle-idle', 5],
      ['oracle-cast', 9],
      ['slime-idle', 5],
      ['slime-attack', 9],
      ['boar-idle', 5],
      ['boar-charge', 10],
      ['goblin-idle', 5],
      ['goblin-slash', 10],
      ['brawler-idle', 5],
      ['brawler-attack', 10],
      ['mystic-idle', 5],
      ['mystic-cast', 9],
      ['sentinel-idle', 5],
      ['sentinel-attack', 10],
    ] as const

    definitions.forEach(([key, frameRate]) => {
      if (!this.textures.exists(key) || this.anims.exists(key)) return
      this.anims.create({
        key,
        frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
        frameRate,
        repeat: -1,
      })
    })
  }

  private trackHitFlashes(state: GameState) {
    const now = this.time.now

    for (const hero of state.heroes) {
      const previous = this.lastHeroHp.get(hero.id)
      if (previous !== undefined && hero.hp < previous) {
        this.hitFlashUntil.set(hero.id, now + 130)
      }
      this.lastHeroHp.set(hero.id, hero.hp)
    }

    state.monsters.forEach((monster) => {
      const key = monster.instanceId
      const previous = this.lastMonsterHp.get(key)
      if (previous !== undefined && monster.hp < previous) {
        this.hitFlashUntil.set(key, now + 140)
      }
      this.lastMonsterHp.set(key, monster.hp)
    })
  }

  private syncEvents(state: GameState) {
    const heroPositions = getHeroPositions(state)
    const monsterPositions = getMonsterPositions(state)

    state.events.forEach((event, index) => {
      const id = eventKey(event, index)
      if (this.seenEvents.has(id)) return
      this.seenEvents.add(id)

      if (event.type === 'hero-attack') {
        const from = heroPositions.get(event.heroId)
        const to = monsterPositions.get(event.targetInstanceId)
        if (!from || !to) return
        this.hitFlashUntil.set(event.targetInstanceId, this.time.now + 150)

        if (event.attackKind === 'arrow') {
          this.effects.push({
            id,
            kind: 'arrow',
            startedAt: this.time.now,
            duration: 360,
            from: from.clone().add(new Phaser.Math.Vector2(22, -24)),
            to: to.clone().add(new Phaser.Math.Vector2(-16, -26)),
            color: 0xf5dc75,
          })
        } else {
          this.effects.push({
            id,
            kind: 'slash',
            startedAt: this.time.now,
            duration: 220,
            at: to.clone().add(new Phaser.Math.Vector2(-4, -24)),
            color: 0xffffff,
          })
        }
      }

      if (event.type === 'hero-skill') {
        if (event.skillKind === 'heal') {
          const caster = heroPositions.get(event.heroId)
          if (!caster) return
          this.effects.push({
            id,
            kind: 'heal',
            startedAt: this.time.now,
            duration: 520,
            at: caster.clone().add(new Phaser.Math.Vector2(50, -26)),
            color: 0x98ff7a,
          })
        } else {
          const from = heroPositions.get(event.heroId)
          const to = event.targetInstanceId ? monsterPositions.get(event.targetInstanceId) : undefined
          if (!from || !to) return
          this.hitFlashUntil.set(event.targetInstanceId!, this.time.now + 170)
          this.effects.push({
            id,
            kind: 'orb',
            startedAt: this.time.now,
            duration: 420,
            from: from.clone().add(new Phaser.Math.Vector2(14, -38)),
            to: to.clone().add(new Phaser.Math.Vector2(-8, -27)),
            color: 0xf875ff,
          })
        }
      }

      if (event.type === 'monster-attack') {
        const target = heroPositions.get(event.targetHeroId)
        if (!target) return
        this.hitFlashUntil.set(event.targetHeroId, this.time.now + 150)
        this.effects.push({
          id,
          kind: 'claw',
          startedAt: this.time.now,
          duration: 240,
          at: target.clone().add(new Phaser.Math.Vector2(-4, -24)),
          color: 0xf6df9d,
        })
      }

      if (event.type === 'monster-defeated') {
        const at = monsterPositions.get(event.monsterInstanceId)
        if (!at) return
        this.effects.push({
          id,
          kind: 'poof',
          startedAt: this.time.now,
          duration: 520,
          at: at.clone().add(new Phaser.Math.Vector2(0, -24)),
          color: 0xd8d3c7,
        })
      }

      if (event.type === 'item-drop') {
        this.effects.push({
          id,
          kind: 'drop',
          startedAt: this.time.now,
          duration: 700,
          at: new Phaser.Math.Vector2(638, 112),
          color: Number.parseInt(RARITY_COLORS[event.item.rarity].slice(1), 16),
        })
      }
    })
  }

  private vfxAtlasFrame(regionId: string, frameIndex: number) {
    const region = vfxRegion(regionId)
    if (!region) return 0
    const frame = Math.min(Math.max(0, frameIndex), region.frames - 1)
    return region.row * TinyRpgScene.VFX_COLUMNS + region.col * region.frames + frame
  }

  private vfxRegionForKind(kind: VisualFx['kind']) {
    const map: Record<VisualFx['kind'], string> = {
      arrow: 'arrow',
      orb: 'orb',
      slash: 'slash',
      claw: 'claw',
      heal: 'heal',
      poof: 'poof',
      drop: 'drop-glow',
    }
    return map[kind]
  }

  private drawEffects(layer: Phaser.GameObjects.Graphics) {
    if (this.reducedMotion) {
      this.vfxSpritePool.forEach((sprite) => sprite.setVisible(false))
      return
    }
    const now = this.time.now
    const activeIds = new Set<string>()
    const atlasReady = this.textures.exists('vfx-atlas')

    for (let index = this.effects.length - 1; index >= 0; index -= 1) {
      const effect = this.effects[index]!
      const age = now - effect.startedAt
      const progress = Phaser.Math.Clamp(age / effect.duration, 0, 1)
      if (progress >= 1) {
        this.effects.splice(index, 1)
        continue
      }

      const alpha = 1 - progress
      const regionId = this.vfxRegionForKind(effect.kind)
      if (atlasReady && regionId) {
        activeIds.add(effect.id)
        let sprite = this.vfxSpritePool.get(effect.id)
        if (!sprite) {
          sprite = this.add.sprite(0, 0, 'vfx-atlas', 0).setDepth(22).setBlendMode(Phaser.BlendModes.ADD)
          this.vfxSpritePool.set(effect.id, sprite)
        }
        const frames = vfxRegion(regionId)?.frames ?? 4
        sprite.setFrame(this.vfxAtlasFrame(regionId, Math.floor(progress * frames)))
        sprite.setAlpha(alpha)
        sprite.setVisible(true)
        if (effect.kind === 'arrow' || effect.kind === 'orb') {
          const x = Phaser.Math.Linear(effect.from.x, effect.to.x, easeOutQuad(progress))
          const y = Phaser.Math.Linear(effect.from.y, effect.to.y, easeOutQuad(progress))
          sprite.setPosition(x, y)
        } else if ('at' in effect) {
          sprite.setPosition(effect.at.x, effect.at.y)
        }
        continue
      }
      if (effect.kind === 'arrow' || effect.kind === 'orb') {
        const x = Phaser.Math.Linear(effect.from.x, effect.to.x, easeOutQuad(progress))
        const y = Phaser.Math.Linear(effect.from.y, effect.to.y, easeOutQuad(progress))
        layer.lineStyle(effect.kind === 'arrow' ? 2 : 3, effect.color, alpha)
        layer.lineBetween(x - 10, y, x + 10, y)
        layer.fillStyle(effect.color, alpha)
        if (effect.kind === 'arrow') {
          layer.fillTriangle(x + 11, y, x + 4, y - 4, x + 4, y + 4)
        } else {
          layer.fillCircle(x, y, 5 + progress * 4)
        }
        continue
      }

      if (effect.kind === 'slash' || effect.kind === 'claw') {
        layer.lineStyle(3, effect.color, alpha)
        layer.beginPath()
        layer.arc(effect.at.x, effect.at.y, 16 + progress * 10, -0.9, 0.7)
        layer.strokePath()
        layer.lineBetween(effect.at.x - 4, effect.at.y + 8, effect.at.x + 12, effect.at.y - 6)
        continue
      }

      if (effect.kind === 'heal') {
        layer.lineStyle(2, effect.color, alpha)
        layer.strokeCircle(effect.at.x, effect.at.y, 10 + progress * 20)
        layer.lineBetween(effect.at.x, effect.at.y - 12, effect.at.x, effect.at.y + 12)
        layer.lineBetween(effect.at.x - 12, effect.at.y, effect.at.x + 12, effect.at.y)
        continue
      }

      if (effect.kind === 'poof') {
        layer.fillStyle(effect.color, alpha)
        for (let dot = 0; dot < 6; dot += 1) {
          const angle = dot * 1.05
          layer.fillCircle(
            effect.at.x + Math.cos(angle) * progress * 24,
            effect.at.y + Math.sin(angle) * progress * 16,
            3,
          )
        }
        continue
      }

      if (effect.kind === 'drop') {
        layer.lineStyle(2, effect.color, alpha)
        layer.strokeCircle(effect.at.x, effect.at.y - progress * 18, 8 + progress * 14)
        layer.fillStyle(effect.color, alpha)
        layer.fillRect(effect.at.x - 4, effect.at.y - 4 - progress * 20, 8, 8)
      }
    }

    for (const [id, sprite] of this.vfxSpritePool) {
      if (!activeIds.has(id)) {
        sprite.setVisible(false)
        this.vfxSpritePool.delete(id)
        sprite.destroy()
      }
    }
  }
}

function recentPulse(total: number, timer: number, windowSeconds: number) {
  const age = total - timer
  if (age < 0 || age > windowSeconds) return 0
  return 1 - age / windowSeconds
}

function getMonsterColor(id: string) {
  if (id.includes('bat')) return 0x6d568f
  if (id.includes('golem')) return 0x8b897f
  if (id.includes('imp')) return 0x6b9f43
  return 0x5c8945
}

function getMonsterActorKey(id: string) {
  if (id.includes('imp')) return 'goblin'
  if (id.includes('golem')) return 'boar'
  return 'slime'
}

function getHeroPositions(state: GameState) {
  const map = new Map<HeroState['id'], Phaser.Math.Vector2>()
  activeHeroes(state).forEach((hero, index) =>
    map.set(hero.id, new Phaser.Math.Vector2(214 + index * 36, 126)),
  )
  return map
}

function getMonsterPositions(state: GameState) {
  const map = new Map<string, Phaser.Math.Vector2>()
  state.monsters.forEach((monster, index) => {
    map.set(monster.instanceId, new Phaser.Math.Vector2(462 + index * 48, 130))
  })
  return map
}

function eventKey(event: CombatEvent, index: number) {
  return `${event.at}:${event.type}:${index}:${'heroId' in event ? event.heroId : ''}:${
    'monsterInstanceId' in event ? event.monsterInstanceId : ''
  }:${'targetInstanceId' in event ? event.targetInstanceId : ''}:${'damage' in event ? event.damage : ''}`
}

function easeOutQuad(value: number) {
  return 1 - (1 - value) * (1 - value)
}
