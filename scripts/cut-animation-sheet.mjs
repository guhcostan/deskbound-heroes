import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const source = 'public/assets/generated/deskbound-heroes-animation-reference-sheet.png'
const outDir = 'public/assets/sprites'
const frameSize = 96

const rows = {
  guardian: 22,
  sharpshot: 194,
  oracle: 362,
  slime: 530,
  boar: 674,
  goblin: 832,
}

const idleX = [32, 185, 337, 490]
const attackX = [663, 838, 1013, 1188]

const actors = [
  { key: 'guardian', y: rows.guardian, h: 150, idle: 'idle', attack: 'attack' },
  { key: 'sharpshot', y: rows.sharpshot, h: 150, idle: 'idle', attack: 'attack' },
  { key: 'oracle', y: rows.oracle, h: 146, idle: 'idle', attack: 'cast' },
  { key: 'slime', y: rows.slime, h: 122, idle: 'idle', attack: 'attack' },
  { key: 'boar', y: rows.boar, h: 132, idle: 'idle', attack: 'charge' },
  { key: 'goblin', y: rows.goblin, h: 132, idle: 'idle', attack: 'slash' },
]

const manifest = {
  frameSize,
  actors: {},
}

await mkdir(outDir, { recursive: true })

for (const actor of actors) {
  manifest.actors[actor.key] = {}
  await buildStrip(actor.key, actor.idle, actor.y, actor.h, idleX, 148)
  await buildStrip(actor.key, actor.attack, actor.y, actor.h, attackX, 175)
}

await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))

async function buildStrip(actorKey, animationKey, top, height, xs, width) {
  const frames = []

  for (const [index, left] of xs.entries()) {
    const extracted = await extractFrame({
      left,
      top,
      width: index === xs.length - 1 && animationKey !== 'idle' ? Math.min(255, 1536 - left - 24) : width,
      height,
    })
    frames.push({ input: extracted, left: index * frameSize, top: 0 })
  }

  const fileName = `${actorKey}-${animationKey}.png`
  await sharp({
    create: {
      width: frameSize * 4,
      height: frameSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(frames)
    .png()
    .toFile(path.join(outDir, fileName))

  manifest.actors[actorKey][animationKey] = {
    file: `/assets/sprites/${fileName}`,
    frames: 4,
  }
}

async function extractFrame(rect) {
  const crop = await sharp(source)
    .extract({
      left: rect.left + 6,
      top: rect.top + 6,
      width: rect.width - 12,
      height: rect.height - 12,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const data = Buffer.from(crop.data)
  const { width, height, channels } = crop.info

  for (let index = 0; index < data.length; index += channels) {
    const r = data[index]
    const g = data[index + 1]
    const b = data[index + 2]
    const sum = r + g + b
    const isBackgroundNavy = r >= 8 && r <= 46 && g >= 12 && g <= 56 && b >= 16 && b <= 68
    const isCellBorder = r >= 42 && r <= 72 && g >= 32 && g <= 62 && b >= 28 && b <= 58
    const preserveBlackOutline = sum < 28

    if ((isBackgroundNavy || isCellBorder) && !preserveBlackOutline) {
      data[index + 3] = 0
    }
  }

  const bounds = getAlphaBounds(data, width, height, channels)
  const trimmed = await sharp(data, { raw: { width, height, channels } })
    .extract(bounds)
    .resize({
      width: 84,
      height: 84,
      fit: 'inside',
      kernel: sharp.kernel.nearest,
      withoutEnlargement: true,
    })
    .png()
    .toBuffer({ resolveWithObject: true })

  const normalized = await sharp({
    create: {
      width: frameSize,
      height: frameSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: trimmed.data,
        left: Math.floor((frameSize - trimmed.info.width) / 2),
        top: frameSize - trimmed.info.height - 8,
      },
    ])
    .png()
    .toBuffer()

  return normalized
}

function getAlphaBounds(data, width, height, channels) {
  let minX = width
  let minY = height
  let maxX = 0
  let maxY = 0

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * channels + 3]
      if (alpha > 0) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }

  if (minX > maxX || minY > maxY) {
    return { left: 0, top: 0, width, height }
  }

  return {
    left: Math.max(0, minX - 2),
    top: Math.max(0, minY - 2),
    width: Math.min(width - minX, maxX - minX + 5),
    height: Math.min(height - minY, maxY - minY + 5),
  }
}
