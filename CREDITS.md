# Credits and licenses

Headcount (v7, *Office Siege*) ships three kinds of third-party media. Everything else
(`index.html`, `game.js`, `content.js`, `logic.js`, `arena.js`, `audio.js`, `render/`,
`sdk.js`, cover art, UI icons) is original work for this game.

## Characters — OpenGame Game Character Database

Source: [opengamehq/game-character-database](https://github.com/opengamehq/game-character-database)
(https://opengame.io/gcd). License: OpenGame Game Character Database License (in force from
2026-12-26) — free for use inside finished games, including browser games and games you sell,
and in store and promo screenshots; **no credit required**; the files may not be
redistributed as an asset pack, library, template or dataset.

The characters are integral to the game: they are packed into `assets/v7/cast/*.glb` with a
shared 15-clip animation set (`anims.glb`) and the game does not work without them. The
repository carries their packed game files because this repository *is* the published game.
Do not extract `assets/v7/cast/` for reuse outside the game; get the original characters
from https://opengame.io/gcd instead.

| Game file | GCD character | Used as |
| --- | --- | --- |
| `founder-arjun.glb` | `arjun-bains` | The Founder |
| `founder-cto.glb` | `anika-koskinen` | The CTO |
| `founder-intern.glb` | `kinetic-mecha-courier-jax` | The Intern |
| `founder-closer.glb` | `defne-kaya` | The Closer |
| `hire.glb` | `mecha-medic-unit-saffron` | Hired teammate (up to 10 on screen) |
| `suit.glb` | `orion-3-fiduciary` | The Suit enemy |
| `boss-manager.glb` | `bram-quist` | The Middle Manager |
| `boss-auditor.glb` | `milena-petrovic` | The Auditor |
| `boss-monolith.glb` | `alloy-monarch-mecha-vanguard` | The Monolith |
| `boss-outage.glb` | `cyber-valkyrie-mecha-soren` | The Outage |
| `boss-model.glb` | `chiara-rinaldi` | The Model |
| `boss-board.glb` | `tomasz-nowak` | The Board |

The other enemy types (Bug, Scope Creep, Email, Meeting, Ping, Firewall, Hallucination) and
all hazards, shots and particles are procedural Three.js geometry made for this game.

## Environment — Polyhaven (CC0 1.0 Universal)

Source: [Polyhaven](https://polyhaven.com). Everything here is CC0 (public domain), no
attribution required; the authors are listed as a courtesy. Files are repacked to 512 px
WebP textures and single-file GLB props in `assets/v7/env/` by `tools/v7/optimize-env.mjs`.

Props (author from the Polyhaven asset page):

- `metal_office_desk` — Ulan Cabanilla
- `modern_arm_chair_01` — Vibrant Nordic
- `desk_lamp_arm_01` — Yann Kervran, Kuutti Siitonen
- `classic_laptop` — Arrangemonk
- `modern_ceiling_lamp_01` — James Ray Cock
- `steel_frame_shelves_01` — James Ray Cock
- `cardboard_box_01` — Rahul Chaudhary
- `potted_plant_01` — Rico Cilliers
- `potted_plant_04` — James Ray Cock
- `CoffeeCart_01` — Joe Seabuhr
- `WetFloorSign_01` — Fran Calvente
- `wall_clock` — PierreB3D
- `security_camera_01` — Alexander Otterbeck, Yann Kervran
- `modern_wooden_cabinet` — Patrik Pangerl
- `Television_01` — Gabriel Radić
- `worn_metal_rack` — Luca B
- `binder_notebook` — DaDrood
- `clipboard` — ProgrammerOnCoffee

PBR texture sets (`assets/v7/env/tex/`): `concrete_floor`, `dirty_carpet`, `rubber_tiles`,
`metal_plate`, `metal_plate_02`, `terrazzo_tiles`, `herringbone_parquet`, `linoleum_brown`,
`painted_concrete`, `plastered_wall`, `white_plaster_02`, `concrete_block_wall`,
`ceiling_interior` — all Polyhaven CC0.

HDRIs (`assets/v7/env/hdri/`): `office_night_1k.hdr`, `evening_street_1k.hdr` — Polyhaven CC0.

## Fonts — SIL Open Font License 1.1

- Bricolage Grotesque (display) — `assets/fonts/BricolageGrotesque-var.woff2`
- Instrument Sans (text) — `assets/fonts/InstrumentSans-var.woff2`

## Engine and libraries

- Three.js r183 and its addons (GLTFLoader, HDRLoader, EffectComposer, RenderPass,
  UnrealBloomPass, ShaderPass, OutputPass, SkeletonUtils, BufferGeometryUtils) — MIT,
  vendored in `vendor/`.
- `sdk.js` — OpenDesignGameSDK baseline adapter from
  [nexu-io/opengame](https://github.com/nexu-io/opengame), Apache License 2.0 (full text in
  `LICENSE`).
- Sound effects and music are synthesized at runtime with WebAudio; there are no audio files.

## Removed from v6

v6 used Kenney CC0 kits (`assets/models/mini`, `tower`, `space`, `factory`). None of those
files ship in v7; the folders were deleted from the game and from the published repository.
