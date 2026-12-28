# Headcount

A one-thumb, portrait arena roguelite about growing a team and surviving the night shift
against Prod. You play a founder from the OpenGame Game Character Database cast, draft office
cards, hire teammates and fight three waves plus a boss in six night offices.

**Play:** https://burakcerit.github.io/vibe-startup/

## How it plays

- **Move:** drag anywhere on the screen (or WASD / arrow keys). Your team follows and fires
  at the nearest enemy.
- **Level up:** pick one of three cards (19 cards, role bonus at 3 copies). Reroll once per
  shift by default.
- **Momentum / Overdrive:** kills and tokens fill Momentum to 100%. Press **Overdrive**
  (or Space / Q) for a short burst of speed and damage.
- **Waves:** three enemy waves, then a boss. Bosses have two phases and telegraphed attacks.
- **Six offices:** Garage, Open Office, Server Room, Cloud Floor, AI Lab, Boardroom, each
  with its own enemy mix, hazard and boss. Each can be replayed on Overtime I–III.
- **Meta:** earn stars and credits, buy 9 company upgrades (3 levels each), unlock 4
  founders, finish 3 rotating contracts, chase achievements and the seeded Daily Crisis
  (`crisis-YYYY-MM-DD`).

Keys: WASD/arrows move, Space or Q Overdrive, 1–3 pick a card, R reroll, P/Esc pause,
M sound.

## Files

- `index.html` — markup, CSS design system, import map.
- `logic.js` — data (tuning, offices, enemies, cards, upgrades, founders, bosses) plus pure
  rules: save, economy, unlocks, daily seed, logic self-tests. It has no imports so the
  OpenGame validator can parse it on its own.
- `content.js` — three-line re-export shim (`export * from './logic.js'`) kept for existing
  imports.
- `arena.js` — pure-ish simulation: run state, enemies, bosses, hazards, bot input.
- `render/arena-render.js` — Three.js presentation layer (offices, cast, FX, post).
- `game.js` — UI flow, input, audio events, 3D boot, `window.__omGame` hook.
- `audio.js` — WebAudio synth SFX and music (no audio files).
- `sdk.js` — OpenGame SDK baseline adapter (Apache-2.0).
- `assets/v7/cast/` — packed GCD cast and shared animations. `assets/v7/env/` — Polyhaven
  CC0 kit. `assets/fonts/` — Bricolage Grotesque and Instrument Sans (OFL).
- `tests/` — `logic-test.mjs` and `arena-test.mjs` (Node).
- `tools/v7/` — cast/env packing scripts and `make-assets-csv.mjs`.
- `design/` — design doc (`v7-arena.md`), plans, `assets.csv`, `verification.md`.
- `LOOP_LOG.md` — visual/play iteration rounds; `ASSETS_NEEDED.md` — honest gaps;
  `CREDITS.md` — licences and sources.

Built with [OpenGame](https://github.com/nexu-io/opengame) (validate, balance simulation,
headless playtest, cover capture, publish).

## Licences

See `CREDITS.md` and `NOTICE`. In short: cast from the OpenGame Game Character Database
(use inside the game only; no credit required; not an asset pack), Polyhaven CC0
environment, OFL fonts, MIT Three.js, Apache-2.0 `sdk.js`, everything else original.
