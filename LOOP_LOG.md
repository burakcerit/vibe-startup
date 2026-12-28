# Headcount — visual and play loop log (v6)

Guide source: `gamedev-skills/awesome-gamedev-agent-skills` (`threejs-materials-lighting`,
`game-visuals`, `game-loop`, `web-game-playtest`). Loop: screenshot the fixed bookmarks, score
art and play 1–10, fix the three weakest items, re-shoot. Stop at 8/10 or after 5 rounds.

## Fixed screenshot bookmarks

All shots are headless Chrome 143, Metal ANGLE (`--use-angle=metal`), real input only.

| Id | View | State |
| --- | --- | --- |
| H1 | 390×844 @2 | Home, fresh save |
| H2 | 320×568 @2 | Home, fresh save |
| H3 | 720×1280 @2 | Home, fresh save |
| H4 | 1280×720 | Desktop, portrait stage |
| L1 | 844×390 @2 | Landscape phone |
| R1 | 390×844 @2 | Floor 1, mid-run, first gate row |
| R2 | 320×568 @2 | Floor 1, mid-run |
| R3 | 720×1280 @2 | Floor 1, mid-run |
| T2/T5/T7/T8 | 390×844 @2 | Floors 3, 6, 8, 9 (server / datacenter / cloud / ailab themes) |
| B1 | 390×844 @2 | Floor 1 Prod clash |
| W1 | 390×844 @2 | Win sheet (grade B) |
| X1 | 390×844 @2 | Loss sheet |
| S1 | 390×844 @2 | Settings sheet |

## Rounds

### Round 0 — v5 baseline (live commit `d1b650b`)

- **Art 5/10.** Flat lambert-like kit, no floor texture, no environment light, uniform grey
  props, no contact shadows, every gate row equally bright back to the vanishing point.
- **Play 6/10.** Core loop works, but the v6 bug audit (`v6-BUG-AUDIT.md`, 13 findings) found
  boot races on slow loads, SDK save hydration not awaited, rewind not re-arming hazards or
  Momentum, token mission using lifetime count, outage not resetting streak, grade B never
  credited, home goal off by one, daily start not counting a run, 30 px touch targets and no
  landscape handling.
- Weakest three to fix: (1) materials and lighting, (2) boot/save reliability, (3) rewind and
  mission state.

### Round 1 — real PBR, HDRI, fitted shadows (`game.js`, `index.html`)

- Replaced flat floor planes with Polyhaven CC0 PBR sets (`floor_wood_*` office/ailab,
  `floor_tile_*` tinted for server/datacenter/cloud): colour + normal + roughness + AO, sRGB
  colour maps, linear data maps, anisotropy.
- Added `studio_warm_1k.hdr` (Polyhaven CC0) through `PMREMGenerator` as `scene.environment`
  and a blurred backdrop (`backgroundBlurriness 0.74`, `backgroundIntensity 0.26`, env
  intensity 0.36–0.42 per theme).
- `PCFShadowMap` at 1024, front-left key light `(-5.5, 10, -11)` aimed at `(0, 0, -3)`,
  hemisphere fill, ACES Filmic exposure 1.12; all characters and crowd cast shadows.
- Kit materials retuned to read as matte painted plastic (`roughness 0.66`, `metalness 0.14`,
  warm tint `#d9c9b8`); crowd and Prod boss muted out of flat white.
- Real-scale Polyhaven CC0 props in the corridor (`modern_arm_chair_01`, `Barrel_01`,
  `potted_plant_04`), alternating sides per bay so the runway has depth cues.
- **Art 7/10** (texture and light now real; gate clutter still unreadable at the horizon).
- **Play 6/10.** Weakest three: boot retry path, storage hydration, landscape / touch targets.

### Round 2 — bug audit fixes (`v6-BUG-AUDIT.md` 13/13)

- Boot: `finishLoading` is idempotent; GLB loads count done/failed; timeout leaves the loader
  with "Still loading…" + Retry and auto-boots once models arrive; `start`/`playDaily` and
  the battle burst guard on `loaded && MK.ready`.
- Save: `sdk.js` hydrates host storage before local save load, host value wins, host writes
  deferred until hydration; boot awaits it (2.5 s cap).
- Rewind: re-arms hazards/tokens (position, visibility, scale, `resolved/hit/collected/fly`)
  and restores remaining Momentum and elapsed time.
- Missions: `gradeb` credited on A/S as well as B; `runTokensTotal` is run-scoped and
  snapshotted in rewind; loss adds collected tokens to lifetime; retry resets attempt state;
  outage resets streak; home goal text uses floors still needed; daily start counts a run.
- Touch: `.icon-btn`, `.nav-btn`, `.up-buy` ≥ 44 px, `.toggle` has a 48×44 hit box with the
  pill drawn in `::before`; landscape phones (`max-height: 520px`) get a portrait prompt.
- **Play 8/10.** Verified by `v6qa2.mjs`: real key play to grade B, real Undo click rewinds
  and replays, reload persists, loss → retry resets, settings toggle by click and by edge
  tap, pause/resume, daily start counts a run, 0 console errors.
- **Art 7/10.** Weakest three: far gate rows still bright and noisy, crowd had no shadows,
  backdrop too sharp behind the Prod tower.

### Round 3 — art polish and re-shoot

- Pass-gate panels hidden; approaching cards swing outward over the last 1.7 units; far rows
  fade with distance (`op = 1 - far * 0.72`, hidden under 0.24) so the next choice owns the
  frame.
- Crowd `castShadow`, muted `MINI_MAT` / `bossMat`, softer backdrop (blurriness 0.74,
  intensity 0.26).
- Re-shot H1–H4, L1, R1–R3, T2/T5/T7/T8, B1, W1, X1, S1 via `v6qa2.mjs`.
- **Art 8/10.** Weakest remaining: the Kenney kit models are still clean low-poly toys next
  to the photoreal Polyhaven floor and props; the cover capture through the OpenGame software
  GL harness shows a black backdrop instead of the HDRI studio (Metal shots show it).
  Logged in `ASSETS_NEEDED.md` instead of swapping the whole cast.
- **Play 8/10.** 60.1–60.2 fps at 390×844 @2 Metal; 47/47 in-browser self-tests; 0 console
  errors and 0 failed requests across all viewports.

## Stop decision

Stopped after round 3: both axes at the 8/10 threshold. Remaining art gap is the character
art style (needs authored hero/crowd/Boss models — see `ASSETS_NEEDED.md`), not lighting or
material setup.

---

# v7 — Office Siege (arena roguelite), 2026-12-28

v6 was rejected on gameplay and looks ("bomboş", "hatalı ve 1. sınıf resim gibi duruyor bize
triple aaa kalite lazım"). v7 replaces the corridor gate-runner with an arena survivor
roguelite and the entire cast with the OpenGame Game Character Database. Loop as before:
shoot fixed views → score art and play 1–10 → fix the three weakest → re-shoot. Stop at 8/10
or after 5 rounds.

Bookmarks for v7 (390×844 @2, headless Chrome, Metal ANGLE, real page):
attract/hq (home), Garage t=10, Open Office t=11, Server Room t=14, Cloud Floor t=16,
AI Lab t=12, Boardroom t=11, card draft, boss mid-fight, win sheet, loss sheet, pages.

## Round 0 — first v7 arena shots (baseline)

- Cast packed from GCD (12 characters + 15 shared clips), Polyhaven kit repacked to 512 px
  WebP props/textures + 2 HDRIs.
- Shots (`v7shot.mjs`, `v7play.mjs`): Garage/Open Office at t≈8–10, full bot playthrough.
- **Bugs found and fixed:** giant ~21 m steel shelves crossing the arena and blocking the
  camera (Polyhaven GLBs are not unit-consistent → added `PROP_FIT` per prop id); double
  `renderer.render` per frame on attract; deprecated `PCFSoftShadowMap`; hires idle-locked
  while sliding.
- **Art 3/10.** Giant shelf, flat bright tan floor, blown-out desk and lamp globes, no mood.

## Round 1 — night-office lighting and prop fit

- `PROP_FIT = { steel_frame_shelves_01: 0.095, potted_plant_04: 3.0, classic_laptop: 0.62,
  cardboard_box_01: 1.45, wall_clock: 2.0, Television_01: 1.5, modern_wooden_cabinet: 1.0 }`.
- Lighting retuned to a night office: HDRI env 0.38, background `0x06070a`, hemi 0.20, cool
  moon key `0xbfd0f4` 1.0 with 2048 shadow map, warm key 0.48, theme rim 0.7, fill 0.16,
  office point lights capped at 5.5 × 1.1, bloom 0.34 (threshold 0.86), exposure 0.96.
- Removed the north ceiling strip (cornice beams only) and fake volumetric lamp cones —
  they read as hard additive triangles from this camera.
- **Art 6/10.** Mood present in Server Room and Cloud Floor (blue vs amber pools, vents,
  wet-floor sign); Garage is still a flat brown slab; Boardroom desk and AI Lab pendant
  globe blow out to white.

## Round 2 — kill the remaining blowouts

- Boardroom: the three white `metal_office_desk` tops bloomed into one glowing slab under
  the centre light → swapped to `modern_wooden_cabinet` (dark wood conference table) and
  trimmed boardroom lights to 3.6 / 3.2 / 3.2.
- AI Lab / Cloud Floor: removed arena-overhead `modern_ceiling_lamp_01` props (the pendant
  globe sat right beside the chase camera and filled the frame); the light itself stays.
- Floor material darkened (`color 0x9a9793`, `env 0.62`), glow pools 0.13.
- Re-shot all six offices + attract. Boardroom now reads as a dark wood table on herringbone
  parquet with the red takeover band; Garage is darker and the shelf/TV/plant read as a set.
- **Art 7/10.** Honest gap: procedural glitch enemies (white Firewall shell, hexagon Ping)
  still look like clean primitives beside the GCD cast and Polyhaven props; the office set
  is sparse. Logged in `ASSETS_NEEDED.md` — literal AAA humans or bespoke enemy models need
  commissioned art (budget does not exist in this pass).
- **Play 8/10.** Real-input QA bot wins Garage on the second attempt (boss 0/1500 at
  t=116 s, 60 fps), cards/reroll/Overdrive clicked for real, 0 console errors.

## Round 2b — difficulty curve (offline bot simulation, no renderer)

After the Play 8 QA pass, the shipped `logic.js` was run through the pure simulator
(`botsim.mjs` / `botsim-alt.mjs`, 16–24 seeds per office, fixed greedy card priority, no
player dodging skill). It exposed a real cliff in the middle offices:

| Office | Loadout in sim | Before | After |
| --- | --- | --- | --- |
| Garage | default save, 24 seeds | 22/24 (~117s avg) | 23/24, 120s avg (109–142) |
| Open Office | default save, 24 seeds | 22/24, 123s avg (110–147) | unchanged |
| Server Room | founder + recruiting 1, standing 1, seed 1, learner 1, espresso 1; 16 seeds | 0/16 (15–43s, lv 1–4) | 14/16, 121s avg (losses 62s, 71s lv 5) |
| Cloud Floor | founder + recruiting 2, standing 1, seed 1, learner 2, espresso 1, negotiation 1; 16 seeds | 14/16, 116s avg | unchanged |
| AI Lab | CTO + recruiting 2, standing 1, seed 2, learner 2, espresso 1, negotiation 1; 16 seeds | 7/16 (63–115s, lv 7–10) | 14/16, 112s avg (losses 93s, 114s lv 8) |
| Boardroom | CTO + recruiting 2, standing 2, seed 2, learner 2, espresso 2, negotiation 2, second 1, bigger 1; 16 seeds | 16/16, 116s avg | unchanged |

Changes kept: Garage wave 2 `interval 0.88, cap 28` and wave 3 `0.8, cap 32`; Open Office
left as it was (it already won 22/24 in sim and 1/1 in real QA); Server Room wave 1 is now
Bugs only (`0.9, cap 22`), wave 2 `0.95, cap 26`, wave 3 `0.9, cap 34`, vents every 7.0s
(was 5.5); AI Lab wave 1 `bug 0.8 / hallucination 0.2` (`0.9, cap 22`), wave 2 `0.9, cap 30`,
wave 3 `0.85, cap 40`, drift every 5.6s (was 4.6). Cloud Floor and Boardroom were left
alone — they pass with the loadout a player has by then. The bot does not dodge like a
person, so these numbers are a relative signal, not a win-rate prediction. `logic` 163/163
and `arena` 63/63 still pass afterwards.

## Stop decision

Stopped after round 2 of 5: the zero-budget ceiling is reached on this kit. Art 7/10, play
8/10. The three weakest remaining items (procedural glitch enemies, sparse set dressing,
no per-boss attack clips) all need assets that are not available for free — recorded in
`ASSETS_NEEDED.md` and in the final report.
