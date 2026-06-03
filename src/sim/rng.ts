export function createRng(seed: number) {
  let value = seed >>> 0

  return () => {
    value += 0x6d2b79f5
    let next = value
    next = Math.imul(next ^ (next >>> 15), next | 1)
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]!
}
