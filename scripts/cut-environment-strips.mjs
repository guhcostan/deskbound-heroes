import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const env = JSON.parse(
  await readFile('public/assets/atlases/environment-regions.json', 'utf8'),
)
const atlasPath = 'public/assets/atlases/deskbound-environment-atlas.png'
const outDir = 'public/assets/backgrounds'

await mkdir(outDir, { recursive: true })

// Optional PNG exports for docs; Phaser uses atlas + environment-regions.json crop.
for (const [act, region] of Object.entries(env.acts)) {
  const target = path.join(outDir, `act-${act}.png`)
  const strip = await sharp(atlasPath)
    .extract({
      left: region.x,
      top: region.y,
      width: region.w,
      height: region.h,
    })
    .toBuffer()

  const position = region.position ?? 'bottom'
  await sharp(strip)
    .trim()
    .resize(720, 180, { fit: 'cover', position, kernel: sharp.kernel.nearest })
    .flatten({ background: '#162b2c' })
    .png()
    .toFile(target)
  console.log(`Wrote ${target}`)
}
