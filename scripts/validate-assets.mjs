import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()

function toPublicPath(url) {
  if (!url) return ''
  const clean = url.replace(/^\//, '')
  return clean.startsWith('public/') ? clean : `public/${clean}`
}

const actBackgrounds = ['1', '2', '3'].map((act) => `public/assets/backgrounds/act-${act}.png`)

const heroPortraits = [
  'guardian',
  'sharpshot',
  'oracle',
  'brawler',
  'mystic',
  'sentinel',
].map((id) => `public/assets/portraits/${id}.png`)

const requiredPng = [
  'public/assets/sprites/brawler-idle.png',
  'public/assets/atlases/deskbound-gui-kit.png',
  'public/assets/atlases/deskbound-item-icons.png',
  'public/assets/atlases/deskbound-environment-atlas.png',
  'public/assets/atlases/deskbound-vfx-atlas.png',
  'public/assets/atlases/deskbound-character-atlas.png',
  'public/assets/sprites/manifest.json',
]

const regionManifests = [
  'public/assets/atlases/gui-regions.json',
  'public/assets/atlases/vfx-regions.json',
  'public/assets/atlases/environment-regions.json',
]

const guiSlices = [
  'public/assets/gui-slices/panel-frame.png',
  'public/assets/gui-slices/dock-tab.png',
  'public/assets/gui-slices/slot.png',
]

async function exists(file) {
  try {
    await access(path.join(root, file))
    return true
  } catch {
    return false
  }
}

let failed = false

for (const file of actBackgrounds) {
  if (!(await exists(file))) {
    console.error(`Missing background: ${file}`)
    failed = true
    continue
  }
  const meta = await sharp(file).metadata()
  if (meta.width !== 720 || meta.height !== 180) {
    console.error(`Background must be 720x180: ${file} (${meta.width}x${meta.height})`)
    failed = true
  }
}

for (const file of heroPortraits) {
  if (!(await exists(file))) {
    console.error(`Missing portrait: ${file}`)
    failed = true
  }
}

for (const file of requiredPng) {
  if (!(await exists(file))) {
    console.error(`Missing: ${file}`)
    failed = true
  }
}

for (const file of guiSlices) {
  if (!(await exists(file))) {
    console.error(`Missing GUI slice: ${file}`)
    failed = true
  }
}

for (const file of regionManifests) {
  if (!(await exists(file))) {
    console.error(`Missing manifest: ${file}`)
    failed = true
    continue
  }
  const json = JSON.parse(await readFile(path.join(root, file), 'utf8'))
  const atlasPath = toPublicPath(json.atlas)
  if (atlasPath && !(await exists(atlasPath))) {
    console.error(`${file} references missing atlas: ${atlasPath}`)
    failed = true
  }
}

const spriteManifest = JSON.parse(
  await readFile(path.join(root, 'public/assets/sprites/manifest.json'), 'utf8'),
)
for (const [actor, anims] of Object.entries(spriteManifest.actors ?? {})) {
  for (const [, meta] of Object.entries(anims)) {
    const spritePath = toPublicPath(meta.file)
    if (spritePath && !(await exists(spritePath))) {
      console.error(`Sprite missing for ${actor}: ${spritePath}`)
      failed = true
    }
  }
}

if (failed) {
  process.exit(1)
}

console.log('Asset validation passed.')
