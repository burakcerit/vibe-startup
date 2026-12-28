# v7 verification record — Headcount: Office Siege

All checks below were run on the final v7 files on 2026-12-28 (UTC; macOS,
`/opt/homebrew/bin/node` v26.13.0; headless Chrome 143 via Playwright; Metal ANGLE unless
stated; OpenGame gates with `APP_DATA_DIR` on the workspace). Harness logs live in
`.tmp-v7qa/harness/*-v7final.log` and `*-v7final.out`.

The final files include one self-test-only change made after the live smoke tripped on a slow
cold network: the Daily Crisis wait inside `runSelfTests()` was raised from 5 s to 20 s
(a cold live Daily start took 7.2 s to fetch Server Room models). Every gate below was re-run
after that change.

## Automated suites

| Check | Command | Result |
| --- | --- | --- |
| Logic unit tests | `node tests/logic-test.mjs` | 163 / 163 pass, 0 fail |
| Arena unit tests | `node tests/arena-test.mjs` | 63 / 63 pass, 0 fail |
| In-browser self-tests (Metal) | `st-time.mjs` → `window.__omGame.runSelfTests()` | 41 / 41 pass, 0 fail; ready at 750 ms; first run 2246 ms, second run 1964 ms |
| In-browser self-tests (SwiftShader gate emulation) | `st-gate.mjs` | 41 / 41 pass, `fail []`, 5390 ms (gate limit 10 000 ms) |
| OpenGame validate | `motion_game_validate {"id":"vibe-startup"}` | passed; 84 local assets (53 image, 31 model3d), 0 diagnostics, 0 warnings |
| OpenGame playtest | `motion_game_playtest {"id":"vibe-startup","requireSelfTests":true}` | 48 / 48 assertions, 41 / 41 self-tests, 0 console errors, 0 failed requests, viewport 720×1280, visualVerification `verified` (changedRatio 0.3471) |
| OpenGame simulate | `motion_game_simulate {"id":"vibe-startup"}` | rule-observation replay: tick 4, winner `player-1`, score 863, result `win`, level 9, kills 120, seconds 148 |
| Cover | `assets/cover.png` (captured earlier, not re-run) | PNG 720×1280 |

Playtest contact sheet: `/Volumes/T7/z6_Coding Projects/opengame-workspace/.diagnostics/playtests/vibe-startup/test-13643ed3-5c67-4f56-a6dd-209120925f59-1-sheet-b244e2a7.jpg`

Simulate scope (gate output): "Deterministic replay of observations passed to production
rules. Covers rule decisions; excludes the mechanics that produce those observations." It is
not a live-play result.

## Regression harness — `qa.mjs` (33 / 33 pass, 0 fail, real input)

- Boot reaches `ready` with credits 0; Play click enters `garage` / `playing`.
- Drag moves the player from 0,3.6 to -2.79,1.74 (d 3.35).
- Pause freezes the clock (1.7 → 1.7); Resume returns to playing; Restart resets hearts 4/4,
  t=0.5, kills 0; Reroll 1 → 0; Overdrive button fires Momentum 99.8 → 0.
- Garage bot run wins on attempt 1: t=113.2, level 8, kills 157, boss hp 0/1500, hp 3, team 4.
- Card draft opened and picked: 7 drafts, 7 picks. Win pays credits 0 → 209; garage record
  2 stars, bestTime 113.2, bestScore 2628. Home button returns to `ready` / home.
- Reload keeps progress: credits 209/209, best 2628/2628, stars 2/2.
- Sound toggle cycles with matching aria-label; all 8 home pages (roadmap, company, founders,
  contracts, daily, records, book, settings) open and back to home.
- Upgrade purchase: recruiting lv 0 → 1, credits 209 → 129. Contract claim: 129 → 169.
- Open Office bot run wins on attempt 1: t=113.7, level 7, kills 112.
- Founder unlock/select: stars 5, CTO enabled, founder = cto.
- Daily seeded start: daily 2026-12-29 (= browser-local date), seed 1514040887, mode Daily Crisis.
- Overtime start: canOt true, overtime 1, office garage, mode Overtime I.
- Idle run dies at t=18 in `server` → loss sheet; Retry resets hearts 3/3, kills 0, t=0.4.
- Final save after the run: credits 397, best 2628, founders founder+cto, garage 2★ /
  openoffice 3★, 3 shifts, 283 kills, 2 boss kills.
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
- Play start: 60.2 fps average, worst frame 16.8 ms (241 frames).
- Play wave 2: 60.0 fps average, worst frame 33.3 ms (361 frames).
- Scene info during sample: garage / founder-arjun / manager, lowSpec false, 0 hires.

OpenGame playtest/validate run under isolated software-GL harnesses; their FPS pacing is not a
GPU performance measurement (same note as v6).

## Harness notes

- `qa.mjs` originally asserted `daily === '2026-12-28'` hardcoded; after UTC midnight the
  browser date is 2026-12-29, so the assertion now compares against the browser-local date
  (seed nonzero and Daily Crisis mode still required). Backup: `.tmp-v7qa/harness/qa.dated-hardcode.bak`.
- `tests/arena-test.mjs` passed `L.parseDateKey('2026-12-28')` (an object) into
  `L.dailyFor()`, which only parses a string key and otherwise falls back to today; it now
  passes `'2026-12-28'`. Production code always passes a string (`TODAY()`), so runtime is
  unaffected. Backup: `.tmp-v7qa/arena-test.before-datefix.bak`.
- Earlier pre-fix live runs showed the 5 s daily wait timing out only on live (cold GitHub
  Pages load: ready 16–27 s, daily start 7.2 s); the 20 s wait removes that false failure.

## Visual record

- `design/v7-arena.md`, `design/v7-plan.md`, `LOOP_LOG.md`, `ASSETS_NEEDED.md` describe the v7
  arena redesign, assets used (Polyhaven night offices under `assets/v7/`) and remaining gaps.
- OpenGame playtest contact sheet (2 frames: initial, post-input) listed above.

## Known gaps (honest)

- The harnesses ran on the T7 source copy (`games/vibe-startup`); the published copy is a
  file-level rsync of that source plus the live smoke below.
- SwiftShader self-test timing (5390 ms) is under the 10 000 ms gate limit; low-end mobile GPU
  timing was not measured on a physical phone.
- Simulate covers production rule decisions only (observations fed into the rules); it does not
  exercise rendering, input, audio or store flows.
- `tests/` and `tools/` are not part of the published site; the publish repo contains the game
  runtime and assets only.

## Live smoke

- `live.mjs https://burakcerit.github.io/vibe-startup/` against commit `2bc2379`, two runs, both
  exit 0: `LIVE PASS shaBad 0` — all 10 sha256 checks SHA-OK (index.html, game.js 71089 B,
  logic.js, content.js, arena.js, audio.js, sdk.js, game.json, render/arena-render.js,
  assets/cover.png), `html has v=7: true`, selfTests 41/41 fails none (readyMs 5061 and 8618),
  Play enters `playing` with garage, hearts 4, team 2, version 7, 0 console errors.
- GitHub Pages propagation: a check ~24 s after the push still served the previous game.js and
  game.json; both matched the local files by ~48 s.
- Before the 20 s daily-wait fix, live runs failed selfTests 35/37 (`dailyStarts`,
  `selfTestException`) while a cold Server Room Daily start took 7.2 s; sha256 and play state
  were already OK on those runs.
