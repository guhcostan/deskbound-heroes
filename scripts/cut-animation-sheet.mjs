import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { ATTACK_X, buildStrip, extractFrame, IDLE_X } from './sprite-cut-utils.mjs'

const animationSource =
  'public/assets/generated/deskbound-heroes-animation-reference-sheet.png'
const characterSource = 'public/assets/atlases/deskbound-character-atlas.png'
const outDir = 'public/assets/sprites'
const portraitDir = 'public/assets/portraits'

const rows = {
  guardian: 22,
  sharpshot: 194,
  oracle: 362,
  slime: 530,
  boar: 674,
  goblin: 832,
}

const fromAnimation = [
  { key: 'guardian', y: rows.guardian, h: 150, idle: 'idle', attack: 'attack' },
  { key: 'sharpshot', y: rows.sharpshot, h: 150, idle: 'idle', attack: 'attack' },
  { key: 'oracle', y: rows.oracle, h: 146, idle: 'idle', attack: 'cast' },
  { key: 'slime', y: rows.slime, h: 122, idle: 'idle', attack: 'attack' },
  { key: 'boar', y: rows.boar, h: 132, idle: 'idle', attack: 'charge' },
  { key: 'goblin', y: rows.goblin, h: 132, idle: 'idle', attack: 'slash' },
]

const fromCharacterAtlas = [
  { key: 'brawler', y: rows.guardian, h: 150, idle: 'idle', attack: 'attack' },
  { key: 'mystic', y: rows.sharpshot, h: 146, idle: 'idle', attack: 'cast' },
  { key: 'sentinel', y: rows.oracle, h: 150, idle: 'idle', attack: 'attack' },
]

const manifest = { frameSize: 96, actors: {} }

await mkdir(outDir, { recursive: true })
await mkdir(portraitDir, { recursive: true })

async function cutActor(actor, source, portraitSource = source) {
  manifest.actors[actor.key] = {}
  const idleFile = `${actor.key}-${actor.idle}.png`
  const attackFile = `${actor.key}-${actor.attack}.png`
  await buildStrip(source, path.join(outDir, idleFile), actor.y, actor.h, IDLE_X, 148)
  await buildStrip(source, path.join(outDir, attackFile), actor.y, actor.h, ATTACK_X, 175)
  const portraitFrame = await extractFrame(portraitSource, {
    left: IDLE_X[0],
    top: actor.y,
    width: 148,
    height: actor.h,
  })
  await sharp(portraitFrame).toFile(path.join(portraitDir, `${actor.key}.png`))
  manifest.actors[actor.key][actor.idle] = {
    file: `/assets/sprites/${idleFile}`,
    frames: 4,
  }
  manifest.actors[actor.key][actor.attack] = {
    file: `/assets/sprites/${attackFile}`,
    frames: 4,
  }
  console.log(`Cut ${actor.key} from ${path.basename(source)}`)
}

for (const actor of fromAnimation) {
  await cutActor(actor, animationSource)
}

for (const actor of fromCharacterAtlas) {
  await cutActor(actor, characterSource, animationSource)
}

await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
console.log('Sprite strips updated.')
