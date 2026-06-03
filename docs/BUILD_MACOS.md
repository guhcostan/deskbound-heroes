# Building Deskbound Heroes on macOS

## Requirements

- Node.js 20+
- Rust (via [rustup](https://rustup.rs/))
- Xcode Command Line Tools (`xcode-select --install`)

## Development

```bash
npm install
npm run assets:heroes   # optional: bootstrap extra hero sprite strips
npm run assets:validate
npm run tauri:dev
```

## Production build (unsigned)

```bash
npm run build
npm run tauri:build
```

The `.app` bundle is written under `src-tauri/target/release/bundle/macos/`.

Because the build is **unsigned**, macOS Gatekeeper may block the first launch. Right-click the app → **Open**, or allow it in **System Settings → Privacy & Security**.

## Code signing (optional)

With an Apple Developer ID:

```bash
codesign --force --deep --sign "Developer ID Application: Your Name" "Deskbound Heroes.app"
xattr -cr "Deskbound Heroes.app"
```

Notarization requires a paid Apple Developer account and is documented by Apple separately.

## CI

GitHub Actions runs `npm run test`, `npm run assets:validate`, and `npm run build` on each push. Tauri bundle steps run only when Rust is available on the runner (see `.github/workflows/ci.yml`).
