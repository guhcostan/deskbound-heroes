import { copyFile, access } from 'node:fs/promises'

const pairs = [
  ['guardian-idle.png', 'brawler-idle.png'],
  ['guardian-attack.png', 'brawler-attack.png'],
  ['oracle-idle.png', 'mystic-idle.png'],
  ['oracle-cast.png', 'mystic-cast.png'],
  ['sharpshot-idle.png', 'sentinel-idle.png'],
  ['sharpshot-attack.png', 'sentinel-attack.png'],
]

const dir = 'public/assets/sprites'

for (const [from, to] of pairs) {
  const source = `${dir}/${from}`
  const target = `${dir}/${to}`
  try {
    await access(source)
    await copyFile(source, target)
    console.log(`Created ${to} from ${from}`)
  } catch {
    console.error(`Skip: missing ${source}`)
  }
}
