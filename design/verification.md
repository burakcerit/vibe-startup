# v7 verification record — Headcount: Office Siege

All checks below were run on the final v7 files on 2026-12-28 (macOS, local Chrome 143,
Metal ANGLE, headless via Playwright; OpenGame gates from this folder). The only test
surface is the existing `window.__omGame` hook (plus `runSelfTests()`) and `window.VibeAudio`.

## Automated suites

| Check | Command | Result |
| --- | --- | --- |
| Pure rules (`logic.js` + `arena.js`) | `node tests/logic-test.mjs && node tests/arena-test.mjs` | logic 163 / 163 pass, arena 63 / 63 pass, 0 fail |
| In-browser self-tests | `window.__omGame.runSelfTests()` | 41 / 41 named checks pass on Metal (~2.0–2.4 s) and under SwiftShader gate emulation (8.8 s, 41 / 41) |
| OpenGame validate | `motion_game_validate {"id":"vibe-startup"}` | passed, `hasLogicModule: true`, 84 local assets (53 image + 31 model3d), 0 diagnostics, 0 warnings |
| OpenGame playtest | `motion_game_playtest {"id":"vibe-startup","requireSelfTests":true}` | 48 / 48 assertions pass, selfTests 41 / 41, 0 console errors, 0 failed requests, visual verified (changedRatio 0.9916, stateChanged), viewport 720×1280 |
| OpenGame simulate | `motion_game_simulate {"id":"vibe-startup"}` | over at tick 4, winners `player-1` (rule-observation scope only; excludes the mechanics that produce observations) |
| OpenGame cover | `motion_game_capture_cover {"id":"vibe-startup"}` | `assets/cover.png`, 720×1280, 575 KB |
| Live deploy | sha256 compare + live Playwright smoke (`live.mjs`) | see live smoke note below |

## v7 QA script (`qa.mjs`, 33 / 33 pass, real input only, 390×844 @2)

Real clicks, keyboard and pointer drags on the live DOM; no debug state mutation to force passes.

- Boot to `ready`, Play Garage enters `playing`; pointer drag moves the founder (0,3.6 → −2.86,1.7);
  pause freezes the clock (1.8 → 1.8), resume continues, restart resets (hearts 4/4, t 0.5, kills 0).
- Reroll spends a reroll (1 → 0); Overdrive fires at full Momentum (100 → 0).
- Garage bot run (real inputs through the app loop): wins on attempt 1 at t=119.2 s, level 7,
  kills 148, boss 1500 → 0; 6 card drafts opened and picked; win pays credits 0 → 229 and
  records Garage 3 stars, best time 119.2, best score 2524, flawless.
- Reload keeps progress (credits 229, best 2524, 3 stars); sound toggle flips muted and its
  `aria-label` (Mute sound ↔ Unmute sound).
- All seven pages open and return home: Roadmap, Company, Founders, Contracts, Daily, Records,
  How to play, Settings.
- Upgrade purchase: Recruiting lv 0 → 1, credits 229 → 149. Contract claim: credits 149 → 189.
- Open Office bot run: wins on attempt 1 at t=115.3 s, level 7, kills 112.
- Founder unlock/select: 6 stars unlock CTO, selection switches to `cto`.
- Daily Crisis: starts `daily=2026-12-28`, seed 1497263268, mode "Daily Crisis", date 12-28.
- Overtime I starts from Roadmap on Garage. Idle death on Server Room shows the loss sheet
  (t=18); Retry resets (hearts 3/3, kills 0, t 0.4).
- 0 console errors on the main page across the whole run.
- Final save: credits 417, best 2524, founders `["founder","cto"]`, Garage 3★ / Open Office 3★.

## Viewports (`vp.mjs`, 5 / 5 pass, fresh browser per size, 0 console errors)

| Size | Home stage | Play stage | Horizontal overflow |
| --- | --- | --- | --- |
| 320×568 | 320×568 | 320×568 | none |
| 360×740 | 360×740 | 360×740 | none |
| 390×844 | 390×844 | 390×844 | none |
| 430×932 | 430×932 | 430×932 | none |
| 768×1024 | 473×1024 (centred) | 473×1024 | none |

Each size checks that `#btn-play`, `#btn-pause` and `#btn-pause-quit` exist and the HUD fits
the stage.

## Performance (Metal ANGLE, rAF sample)

| Screen | fps | Worst frame |
| --- | --- | --- |
| Home (attract) | 60.1 | 16.8 ms |
| Play start | 60.1 | 16.8 ms |
| Play wave 2 | 60.0 | 33.3 ms |

OpenGame's isolated playtest runs software GL (SwiftShader) and reports ~3–8 fps; that is the
gate browser, not GPU performance. Software GL is detected at boot: the renderer drops
antialiasing, shadows, bloom and HDR environment, and the home lobby cast stays hidden.

## Software-GL (gate browser) notes

- OpenGame's gate browser launches Chrome with `--use-gl=swiftshader --use-angle=swiftshader`
  at 720×1280 @1. Under that renderer the self-test took 28.9 s before the fixes and tripped
  the 10 s gate timeout.
- Fixes shipped in the game: `frame()` catches up to real time (up to 0.25 s of simulation per
  frame, 16 steps at 60 Hz); `detectSoftwareGl()` switches the renderer to a low-spec path;
  cast, props and textures warm in the background after the home screen; the home screen paints
  one attract frame before reporting ready; `runSelfTests()` pauses WebGL draws while the
  simulation, DOM and input keep running on the normal 60 Hz loop.
- Emulated gate run (`st-gate.mjs`, same Chrome flags and viewport): 41 / 41 checks pass in
  8.75 s. The official `motion_game_playtest --requireSelfTests` passes 41 / 41 as well.

## Visual record

- `LOOP_LOG.md`: renderer and content rounds, balance tune (Round 2b), Art 7 / 10, Play 8 / 10.
- `design/v7-arena.md`: arena rules, content tables, balance targets.
- `design/assets.csv` (106 rows, 65.1 MB), `CREDITS.md`, `NOTICE`: GCD cast, Polyhaven CC0
  kit, fonts; licences and exclusions.
- `design/v8-social-brief.md`: reference analysis (Among Us / Goose Goose Duck) and the
  non-binding "Open Floor" concept brief; no v8 code exists.
- `publish/store/v7/` (outside the site repo): 12 images, 780×1688 — home, garage start,
  card draft, wave 2, wave 3, boss, win sheet, open office, server room, cloud floor, AI lab,
  boardroom.

## Known gaps (honest)

- 3D art is 7 / 10 by our own review: the GCD cast is strong, but the glitch enemies are
  procedural/instanced shapes, bosses borrow founder rigs (no bespoke attack clips), and set
  dressing is sparse.
- AI lab and boardroom store shots were re-taken after moving the player away from static
  ceiling-light glare; the boardroom floor still shows a grainy specular sparkle next to the
  table, and neither shot has an enemy on screen.
- Audio is WebAudio synthesis; it was not listened to on a physical phone. Haptics use
  `navigator.vibrate` and were not observed on a device.
- iOS Safari safe-area insets, `dvh` and low-power GPU behaviour were not tested on a real
  iPhone; headless runs use 0 px insets. A physical-phone play session is still pending.
- The software-GL path is a fallback for CI and gate browsers; it looks flatter than the Metal
  path by design (no shadows, bloom or HDRI environment).
- OpenGame playtest / simulate are isolated harness runs; they do not exercise a real store
  portal session, ads or payments (none are configured).

## Live smoke — https://burakcerit.github.io/vibe-startup/ (2026-12-28 19:5x)

- `live.mjs` after the `ad521d9` push: `LIVE PASS shaBad 0` — sha256 matched for all 10
  files (index.html, game.js, logic.js, content.js, arena.js, audio.js, sdk.js, game.json,
  render/arena-render.js, assets/cover.png).
- Live page: `html has v=7: true`, self-tests 41 / 41, 0 failures; Play enters `playing`
  with office garage, hearts 4, team 2, version 7; 0 console errors.
- Note: the first check 25 s after push still served the previous v6 build (9 sha mismatches);
  GitHub Pages had propagated by the next check (~45 s later).
