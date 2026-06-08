import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const environmentAtlas = 'public/assets/atlases/deskbound-environment-atlas.png'
const itemAtlas = 'public/assets/atlases/deskbound-item-icons.png'
const runtimeDir = 'public/assets/runtime'
const iconDir = path.join(runtimeDir, 'icons')

await mkdir(iconDir, { recursive: true })

await buildBattleBackdrop()
await buildItemIcons()

async function buildBattleBackdrop() {
  const distantForest = await sharp(environmentAtlas)
    .extract({ left: 0, top: 48, width: 1536, height: 158 })
    .resize({ width: 720, height: 142, fit: 'fill', kernel: sharp.kernel.nearest })
    .png()
    .toBuffer()

  const ground = await sharp(environmentAtlas)
    .extract({ left: 20, top: 598, width: 420, height: 64 })
    .resize({ width: 458, height: 44, fit: 'fill', kernel: sharp.kernel.nearest })
    .png()
    .toBuffer()

  await sharp({
    create: {
      width: 720,
      height: 180,
      channels: 4,
      background: '#173234',
    },
  })
    .composite([
      { input: distantForest, left: 0, top: 0 },
      { input: ground, left: 181, top: 130 },
    ])
    .png()
    .toFile(path.join(runtimeDir, 'battle-backdrop.png'))
}

async function buildItemIcons() {
  const atlasSize = 1254
  const cols = 8
  const cell = atlasSize / cols
  const slots = {
    weapon: { col: 0, row: 0 },
    helm: { col: 0, row: 2 },
    armor: { col: 0, row: 3 },
    boots: { col: 0, row: 4 },
    charm: { col: 4, row: 5 },
    ring: { col: 0, row: 5 },
  }

  const manifest = {}

  for (const [slot, frame] of Object.entries(slots)) {
    const left = Math.round(frame.col * cell)
    const top = Math.round(frame.row * cell)
    const right = Math.round((frame.col + 1) * cell)
    const bottom = Math.round((frame.row + 1) * cell)
    const normalized = await normalizeIcon({
      left,
      top,
      width: right - left,
      height: bottom - top,
    })
    const fileName = `${slot}.png`
    await sharp({
      create: {
        width: 64,
        height: 64,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: normalized, left: 4, top: 4 }])
      .png()
      .toFile(path.join(iconDir, fileName))
    manifest[slot] = `/assets/runtime/icons/${fileName}`
  }

  await writeFile(path.join(iconDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
}

async function normalizeIcon(rect) {
  const crop = await sharp(itemAtlas)
    .extract(rect)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const data = Buffer.from(crop.data)
  const { width, height, channels } = crop.info

  for (let index = 0; index < data.length; index += channels) {
    const alpha = data[index + 3]
    const r = data[index]
    const g = data[index + 1]
    const b = data[index + 2]
    const isDarkCellBackground = alpha > 0 && r < 20 && g < 20 && b < 24
    if (isDarkCellBackground) data[index + 3] = 0
  }

  const bounds = getAlphaBounds(data, width, height, channels)

  return sharp(data, { raw: { width, height, channels } })
    .extract(bounds)
    .resize({
      width: 56,
      height: 56,
      fit: 'inside',
      kernel: sharp.kernel.nearest,
      withoutEnlargement: true,
    })
    .png()
    .toBuffer()
}

function getAlphaBounds(data, width, height, channels) {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * channels + 3] > 10) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { left: 0, top: 0, width, height }
  }

  return {
    left: Math.max(0, minX - 3),
    top: Math.max(0, minY - 3),
    width: Math.min(width - Math.max(0, minX - 3), maxX - minX + 7),
    height: Math.min(height - Math.max(0, minY - 3), maxY - minY + 7),
  }
}
