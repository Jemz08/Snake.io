# Third-Party Notices & Attributions

This project integrates selected pixel-art VFX core utilities and effect modules from **patch-gg/pixelfx** under the MIT License.

---

## patch-gg/pixelfx

- **Source:** https://github.com/patch-gg/pixelfx
- **Showcase:** https://patch.gg/patch/pixel-effects
- **License:** MIT License (`src/game/vfx/pixelfx/LICENSE`)
- **Copyright:**
  - Copyright (c) 2026 Patch
  - Copyright (c) 2026 Hugo Duprez (Sprite Fusion — https://www.spritefusion.com/pixel-art-vfx)

Included files reside in `src/game/vfx/pixelfx/` with their original MIT `LICENSE`, `NOTICE.md`, and per-file attribution headers preserved intact. Selected core modules (`math.js`, `color.js`, `particles.js`, `shapes.js`, `sim.js`, `font.js`, `painter.js`, `fx.js`) and curated top-down-compatible effect modules are used via a runtime sprite-strip atlas cache (`src/game/vfx/PixelFxAtlas.ts`) to layer crisp pixel-art VFX over the 3D snake arena.
