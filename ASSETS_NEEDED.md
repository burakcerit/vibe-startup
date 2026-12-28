# Assets needed (v7 honest gaps)

v7 swaps the whole cast to the OpenGame Game Character Database and the sets to a Polyhaven
CC0 night-office kit, so several v6 gaps are closed. What is still below the "literal AAA"
bar is listed here; none of it blocks the game from running.

| Priority | Asset | Why | What ships instead | Suggested source / spec |
| --- | --- | --- | --- | --- |
| High | Bespoke 3D models for the 7 procedural glitch enemies (Bug, Scope Creep, Email, Ping, Meeting, Firewall, Hallucination) | They read as clean primitive shapes next to the GCD cast and the scanned office props | Instanced procedural geometry with emissive cores in `render/arena-render.js` | Authored PBR creatures, 2–5k tris each, one idle/hit clip; or a CC0/commercial pack recorded in CREDITS |
| High | Per-boss attack animations and VFX | Bosses use the shared GCD clips (roar, blast, cast, taunt…); attacks are telegraphed by decals and projectiles rather than body animation | Shared 15-clip set on the GCD skeleton + procedural telegraphs, orbs, lanes, lightning | 4–6 bespoke boss clips per boss (charge, slam, sweep, summon, phase-2) or a paid animation set |
| Medium | Literal photoreal human cast | GCD is a stylized AAA-PBR cast (mechs / armored characters), not studio-photoreal humans. This is the ceiling of the zero-budget path | 12 GCD characters (see CREDITS.md) | Commissioned hero + 4 enemy models (typical indie rates €150–500 per small set) |
| Medium | Office set dressing beyond the 18-prop kit (whiteboards, doors, cable trays, partitions, monitors with live content) | Rooms read as "night office" but are sparse; the window band is a painted skyline canvas | 18 Polyhaven props, 13 PBR texture sets, 2 HDRIs, procedural walls/windows/vents | Polyhaven CC0 / Quaternius CC0 models, or authored kit pieces |
| Medium | Phone on-device pass (iOS Safari + a mid-range Android) | Everything here was checked in headless Chrome on macOS with Metal ANGLE; safe areas, thermal throttling and touch latency need a real phone | `#rotate` overlay, safe-area CSS, pixel ratio cap 2 | One manual QA session per device |
| Low | Recorded SFX / music stems | The WebAudio synth is functional but thin compared with the visuals | `audio.js` oscillator/noise synth | Short CC0 foley pack + one music loop |
| Low | Store capsule art (1280×720 / 1024×500) | `assets/cover.png` is a real 720×1280 gameplay capture; a wide capsule needs a key-art pass | `assets/cover.png` | Art-directed composition with the founder and a boss |
| Low | DoF / colour-grade post | Cut for frame cost; look is ACES + bloom + CSS vignette | EffectComposer (RenderPass, UnrealBloomPass, OutputPass) | Grade LUT + cheap fake-DoF if a device budget allows |

## Blocked or not used in this pass

- Sketchfab needs an account token; not fetched. Paid character packs / commissioned art
  need budget (not spent). No generated art is shipped.
- GCD characters are used under their own licence and are **not** an asset library: to use
  the same characters elsewhere, get them from https://opengame.io/gcd.

## Satisfied in v7

GCD cast (12 characters + 15 shared clips), Polyhaven props/textures/HDRIs under
`assets/v7/`, fonts under `assets/fonts/`. Full list with licences: `design/assets.csv`.
