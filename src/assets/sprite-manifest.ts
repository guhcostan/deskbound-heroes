import manifest from '../../public/assets/sprites/manifest.json'

export type SpriteManifest = typeof manifest

export const SPRITE_MANIFEST: SpriteManifest = manifest

export function spriteSheetKey(actor: string, animation: string) {
  return `${actor}-${animation}`
}
