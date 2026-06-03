import sharp from 'sharp'

export const FRAME_SIZE = 96

export const IDLE_X = [32, 185, 337, 490]
export const ATTACK_X = [663, 838, 1013, 1188]

export function getAlphaBounds(data, width, height, channels) {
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

export function keyAlpha(data, width, height, channels) {
  for (let index = 0; index < data.length; index += channels) {
    const r = data[index]
    const g = data[index + 1]
    const b = data[index + 2]
    const sum = r + g + b
    const spread = Math.max(r, g, b) - Math.min(r, g, b)
    const isBackgroundNavy = r >= 8 && r <= 46 && g >= 12 && g <= 56 && b >= 16 && b <= 68
    const isCellBorder = r >= 42 && r <= 72 && g >= 32 && g <= 62 && b >= 28 && b <= 58
    const isGreyMatte = r >= 58 && r <= 168 && g >= 58 && g <= 168 && b >= 58 && b <= 168
    const isDesaturatedFringe =
      spread < 34 && sum >= 105 && sum <= 430 && !(r < 40 && g < 40 && b < 40)
    const preserveBlackOutline = sum < 28

    if (
      (isBackgroundNavy || isCellBorder || isGreyMatte || isDesaturatedFringe) &&
      !preserveBlackOutline
    ) {
      data[index + 3] = 0
    }
  }

  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = (y * width + x) * channels
        if (data[index + 3] === 0) continue
        const r = data[index]
        const g = data[index + 1]
        const b = data[index + 2]
        const sum = r + g + b
        const spread = Math.max(r, g, b) - Math.min(r, g, b)
        if (sum < 40 || spread > 42) continue

        let touchesTransparent = false
        for (let oy = -1; oy <= 1; oy += 1) {
          for (let ox = -1; ox <= 1; ox += 1) {
            if (ox === 0 && oy === 0) continue
            const nx = x + ox
            const ny = y + oy
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
              touchesTransparent = true
              break
            }
            const neighbor = (ny * width + nx) * channels + 3
            if (data[neighbor] === 0) {
              touchesTransparent = true
              break
            }
          }
          if (touchesTransparent) break
        }

        if (touchesTransparent) data[index + 3] = 0
      }
    }
  }
}

export async function extractFrame(source, rect) {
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
  keyAlpha(data, width, height, channels)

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

  return sharp({
    create: {
      width: FRAME_SIZE,
      height: FRAME_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: trimmed.data,
        left: Math.floor((FRAME_SIZE - trimmed.info.width) / 2),
        top: FRAME_SIZE - trimmed.info.height - 8,
      },
    ])
    .png()
    .toBuffer()
}

export async function buildStrip(source, outPath, top, height, xs, width) {
  const frames = []

  for (const [index, left] of xs.entries()) {
    const extracted = await extractFrame(source, {
      left,
      top,
      width: index === xs.length - 1 ? Math.min(255, 1536 - left - 24) : width,
      height,
    })
    frames.push({ input: extracted, left: index * FRAME_SIZE, top: 0 })
  }

  await sharp({
    create: {
      width: FRAME_SIZE * 4,
      height: FRAME_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(frames)
    .png()
    .toFile(outPath)
}
