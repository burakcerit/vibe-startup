# Headcount

A one-thumb, portrait 3D arcade game about growing a team and beating Prod on every floor.

**Play:** https://burakcerit.github.io/vibe-startup/

Drag left/right (or Arrow keys / A-D) to steer a robot founder and a growing team through
math gates: pick the boost gate (+ or ×) over the trap gate (− or ÷). Dodge outages, grab
bonus tokens, fire Momentum and rewind a bad pick. After the last gate, tap to push past
Prod's incident count and clear the floor. Floors take about 15 seconds. Climb from Side
project to IPO, spend credits on upgrades, take the daily challenge and finish three shift
missions at a time.

Keys: Left/Right or A/D steer, Space/tap during the Prod clash, Q Momentum, Z rewind,
P pause, M sound.

Built with [OpenGame](https://github.com/nexu-io/opengame) (validate, balance simulation,
headless playtest, cover capture, publish).

## Credits

- 3D models: [Kenney](https://kenney.nl) CC0 kits — Mini Characters, Tower Defense Kit, Space Station Kit, Factory Kit (see `assets/models/CREDITS.md`).
- Props, HDRI and PBR floor textures: [Polyhaven](https://polyhaven.com) CC0 — `studio_warm`, `dark_wooden_planks`, `floor_tiles_06`, `modern_arm_chair_01`, `Barrel_01`, `potted_plant_04` (see `assets/models/CREDITS.md`).
- Fonts: Bricolage Grotesque and Instrument Sans under the SIL Open Font License 1.1.
- Engine: Three.js r183 (MIT), vendored locally with its post-processing, GLTF/HDR loaders, skeleton and geometry utilities.
- Visual/play iteration log: `LOOP_LOG.md`. Remaining asset gaps: `ASSETS_NEEDED.md`.
