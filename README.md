# Deskbound Heroes

Deskbound Heroes is a free, open source, compact idle RPG for macOS. It is built to live as a tiny desktop companion: keep the battle strip on screen, click it to open the manager menu, upgrade your party, then collapse it back down while the run continues.

This project is inspired by the tiny taskbar RPG format, but it is not affiliated with TBH: Task Bar Hero, Nugem Studio, Tesseract Studio, Valve, or Steam. Names, systems wording, code, and assets in this repository are original.

![Deskbound Heroes mini mode](docs/screenshots/mini-mode.png)

![Deskbound Heroes manager mode](docs/screenshots/manager-mode.png)

## Design Goals

- Small macOS window that can stay near the bottom of the screen.
- Click-to-expand manager menu, like a desktop companion game.
- Automated party combat with visible attacks, projectiles, spells, monster hits, drops, and loot feedback.
- Idle progression with local save and capped offline progress.
- Original pixel-art direction and generated project assets.
- No paid mechanics of any kind.

## No Monetization

Deskbound Heroes is free software.

- No paid DLC.
- No premium currency.
- No ads.
- No real-money market.
- No pay-to-win systems.
- No gameplay locked behind payment.

Optional donations are welcome through Ko-fi: <https://ko-fi.com/guhcostan>

## Current Features

- Vite + TypeScript frontend.
- Phaser battle strip with animated procedural placeholders.
- Tauri macOS shell configuration.
- Mini mode: compact battle-only view.
- Manager mode: formation, inventory, forge actions, status, and activity log.
- Pure simulation module for combat, loot, equipment, crafting, unlocks, save, and offline progress.
- Generated art-direction atlas and animation reference sheet stored in `public/assets/generated/`.
- Reproducible sprite-cutting pipeline that turns the generated animation sheet into transparent Phaser sprite strips.
- Full generated asset drop for GUI, item icons, environment tiles, VFX, and additional character/monster atlas under `public/assets/atlases/`.

The generated references are:

```text
public/assets/generated/deskbound-heroes-art-direction-atlas.png
public/assets/generated/deskbound-heroes-animation-reference-sheet.png
```

The current playable sprite strips are generated into:

```text
public/assets/sprites/
```

The current full asset atlases are:

```text
public/assets/atlases/deskbound-gui-kit.png
public/assets/atlases/deskbound-item-icons.png
public/assets/atlases/deskbound-environment-atlas.png
public/assets/atlases/deskbound-vfx-atlas.png
public/assets/atlases/deskbound-character-atlas.png
```

See `docs/ASSETS.md` for the generation and transparency workflow.

Regenerate sprite strips from the current animation reference sheet:

```bash
npm run assets:cut
```

Generate a local contact sheet for atlas QA:

```bash
npm run assets:contact
```

## Roadmap

- Improve frame cleanup and character-specific animation timing.
- Add more hero classes, monster families, zones, bosses, and item affixes.
- Add rune/sigil progression and better automation unlocks.
- Add signed macOS release packaging.
- Add accessibility options for reduced motion and larger UI scale.

## Development

Install dependencies:

```bash
npm install
```

Run the browser build:

```bash
npm run dev
```

Run tests:

```bash
npm run test
```

Build the web app:

```bash
npm run build
```

Run the macOS shell:

```bash
npm run tauri:dev
```

Tauri requires Rust and Cargo. If `rustc` is missing, install Rust from <https://rustup.rs/> before running Tauri commands.

## Asset Policy

Use original assets only. Do not copy screenshots, sprites, UI panels, logos, character designs, or other files from commercial games.

Generated project assets should live under:

```text
public/assets/generated/
```

The current AI-generated sheets are references and source material for project-owned assets; they still need frame cutting, normalization, and in-game validation before they are treated as final animation sprites.

## Contributing

Contributions are welcome. Good first areas:

- Sprite cutting and animation integration.
- Combat readability and effects.
- UI polish for mini/manager mode.
- Balance tuning for idle progression.
- macOS packaging and release automation.

Please keep the project free, original, and open source.

## License

MIT. See [LICENSE](./LICENSE).
