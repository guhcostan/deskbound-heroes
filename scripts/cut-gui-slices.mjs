import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const gui = JSON.parse(
  await readFile('public/assets/atlases/gui-regions.json', 'utf8'),
)
const outDir = 'public/assets/gui-slices'
const atlasPath = 'public/assets/atlases/deskbound-gui-kit.png'

await mkdir(outDir, { recursive: true })

for (const [id, region] of Object.entries(gui.regions)) {
  const target = path.join(outDir, `${id}.png`)
  await sharp(atlasPath)
    .extract({
      left: region.x,
      top: region.y,
      width: region.w,
      height: region.h,
    })
    .png()
    .toFile(target)
  console.log(`Wrote ${target}`)
}
