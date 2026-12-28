# v7 verification record — Headcount: Office Siege

All checks below were run on the final v7 files on 2026-12-28 (local, macOS,
`/opt/homebrew/bin/node` v26.13.0; headless Chrome 143 via Playwright; Metal ANGLE unless
stated; OpenGame gates with `APP_DATA_DIR` on the workspace). Harness logs live in
`.tmp-v7qa/harness/*-v7final.log` and `*-v7final.out`.

## Automated suites

| Check | Command | Result |
| --- | --- | --- |
| Logic unit tests | `node tests/logic-test.mjs` | 163 / 163 pass, 0 fail |
| Arena unit tests | `node tests/arena-test.mjs` | 63 / 63 pass, 0 fail |
| In-browser self-tests (Metal) | `st-time.mjs` → `window.__omGame.runSelfTests()` | 41 / 41 pass, 0 fail; ready at 1958 ms; first run 3290 ms, second run 2452 ms |
| In-browser self-tests (SwiftShader gate emulation) | `st-gate.mjs` | 41 / 41 pass, `fail []`, 7203 ms (gate limit 10 000 ms) |
| OpenGame validate | `motion_game_validate {"id":"vibe-startup"}` | passed; 84 local assets (53 image, 31 model3d), 0 diagnostics, 0 warnings |
| OpenGame playtest | `motion_game_playtest {"id":"vibe-startup","requireSelfTests":true}` | 48 / 48 assertions, 41 / 41 self-tests, 0 console errors, 0 failed requests, viewport 720×1280, visualVerification `verified` (changedRatio 0.3363) |
| OpenGame simulate | `motion_game_simulate {"id":"vibe-startup"}` | rule-observation replay: tick 4, winner `player-1`, score 863, result `win`, level 9, kills 120, seconds 148 |
| Cover | `assets/cover.png` (captured earlier, not re-run) | PNG 720×1280 |

Playtest contact sheet: `/Volumes/T7/z6_Coding Projects/opengame-workspace/.diagnostics/playtests/vibe-startup/test-656b5518-e8bf-4269-9b57-8b28811d6095-1-sheet-ecec35e8.jpg`

Simulate scope (gate output): "Deterministic replay of observations passed to production
rules. Covers rule decisions; excludes the mechanics that produce those observations." It is
not a live-play result.

## Regression harness — `qa.mjs` (33 / 33 pass, 0 fail, real input)

- Boot reaches `ready` with credits 0; Play click enters `garage` / `playing`.
- Drag moves the player from 0,3.6 to -2.86,1.7 (d 3.43).
- Pause freezes the clock (1.8 → 1.8); Resume returns to playing; Restart resets hearts 4/4,
  t=0.5, kills 0; Reroll 1 → 0; Overdrive button fires Momentum 100 → 0.
- Garage bot run wins on attempt 1: t=119.2, level 7, kills 148, boss hp 0/1500, hp 5, team 4.
- Card draft opened and picked: 6 drafts, 6 picks. Win pays credits 0 → 229; garage record
  3 stars, bestTime 119.2, bestScore 2524. Home button returns to `ready` / home.
- Reload keeps progress: credits 229/229, best 2524/2524, stars 3/3.
- Sound toggle cycles with matching aria-label; all 8 home pages (roadmap, company, founders,
  contracts, daily, records, book, settings) open and back to home.
- Upgrade purchase: recruiting lv 0 → 1, credits 229 → 149. Contract claim: 149 → 189.
- Open Office bot run wins on attempt 1: t=115.3, level 7, kills 112.
- Founder unlock/select: stars 6, CTO enabled, founder = cto.
- Daily seeded start: daily 2026-12-28, seed 1497263268, mode Daily Crisis.
- Overtime start: canOt true, overtime 1, office garage, mode Overtime I.
- Idle run dies at t=18 in `server` → loss sheet; Retry resets hearts 3/3, kills 0, t=0.4.
- Final save after the run: credits 417, founders founder+cto, 3 shifts, 273 kills.
- 0 console errors on the main page.

## Viewports — `vp.mjs` (5 / 5 pass)

| Viewport | Home scrollWidth | Stage box (x,y,w,h) | Play HUD | Errors |
| --- | --- | --- | --- | --- |
| 320×568 | 320/320 | 320,568,0,0 | 320,568 | 0 |
| 360×740 | 360/360 | 360,740,0,0 | 360,740 | 0 |
| 390×844 | 390/390 | 390,844,0,0 | 390,844 | 0 |
| 430×932 | 430/430 | 430,932,0,0 | 430,932 | 0 |
| 768×1024 | 768/768 | 473,1024,0,147 | 473,1024 | 0 |

## Performance — `perf.mjs` (Metal)

- Home attract: 60.1 fps average, worst frame 16.8 ms (181 frames).
- Play start: 59.2 fps average, worst frame 66.7 ms (237 frames).
- Play wave 2: 59.4 fps average, worst frame 99.9 ms (357 frames).
- Scene info during sample: garage / founder-arjun / manager, lowSpec false, 0 hires.

OpenGame playtest/validate run under isolated software-GL harnesses; their FPS pacing is not a
GPU performance measurement (same note as v6).

## Visual record

- `design/v7-arena.md`, `design/v7-plan.md`, `LOOP_LOG.md`, `ASSETS_NEEDED.md` describe the v7
  arena redesign, assets used (Polyhaven night offices under `assets/v7/`) and remaining gaps.
- OpenGame playtest contact sheet (2 frames: initial, post-input) listed above.

## Known gaps (honest)

- The regression harnesses ran on the T7 source copy (`games/vibe-startup`); the published copy
  is a file-level rsync of that source plus the live smoke below.
- SwiftShader self-test timing (7203 ms) is under the 10 000 ms gate limit but slower than the
  Metal local run (2452–3290 ms); low-end mobile GPU timing was not measured on a physical phone.
- Simulate covers production rule decisions only (observations fed into the rules); it does not
  exercise rendering, input, audio or store flows.
- `tests/` and `tools/` are not part of the published site; the publish repo contains the game
  runtime and assets only.

## Live smoke

Pending until after publish (see final commit).
