import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const sourceDir = process.argv[2]
const outputPath = process.argv[3]

if (!sourceDir || !outputPath) {
  console.error('Usage: node scripts/make-generated-contact-sheet.mjs <source-dir> <output.png>')
  process.exit(1)
}

const files = fs
  .readdirSync(sourceDir)
  .filter((file) => file.endsWith('.png'))
  .map((file) => ({
    file,
    mtime: fs.statSync(path.join(sourceDir, file)).mtimeMs,
  }))
  .sort((a, b) => a.mtime - b.mtime)

const tileWidth = 340
const tileHeight = 250
const columns = 3

const composites = await Promise.all(
  files.map(async ({ file }, index) => {
    const label = `${index} ${file.slice(0, 22)}`
    const labelSvg = Buffer.from(`
      <svg width="320" height="30" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="30" fill="#111111"/>
        <text x="8" y="20" fill="#ffffff" font-family="Arial" font-size="14">${label}</text>
      </svg>
    `)
    const thumb = await sharp(path.join(sourceDir, file))
      .resize({ width: 320, height: 220, fit: 'inside' })
      .png()
      .toBuffer()
    const metadata = await sharp(thumb).metadata()
    const input = await sharp({
      create: {
        width: 320,
        height: 250,
        channels: 4,
        background: '#222222',
      },
    })
      .composite([
        { input: labelSvg, top: 0, left: 0 },
        {
          input: thumb,
          top: 30 + Math.max(0, Math.floor((220 - (metadata.height ?? 220)) / 2)),
          left: Math.max(0, Math.floor((320 - (metadata.width ?? 320)) / 2)),
        },
      ])
      .png()
      .toBuffer()

    return {
      input,
      left: (index % columns) * tileWidth,
      top: Math.floor(index / columns) * tileHeight,
    }
  }),
)

await sharp({
  create: {
    width: columns * tileWidth,
    height: Math.max(tileHeight, Math.ceil(files.length / columns) * tileHeight),
    channels: 4,
    background: '#000000',
  },
})
  .composite(composites)
  .png()
  .toFile(outputPath)
