# 3D model credits

All 3D models in this folder come from the Kenney asset packs below, released under
**CC0 1.0 Universal (Public Domain Dedication)** — https://creativecommons.org/publicdomain/zero/1.0/
No attribution is required; this file records the source for the project.

| Folder | Source pack | Author | URL |
| --- | --- | --- | --- |
| `mini/` | Mini Characters 1 | Kenney (kenney.nl) | https://kenney.nl/assets/mini-characters-1 |
| `tower/` | Tower Defense Kit | Kenney (kenney.nl) | https://kenney.nl/assets/tower-defense-kit |
| `space/` | Space Station Kit | Kenney (kenney.nl) | https://kenney.nl/assets/space-station-kit |
| `factory/` | Factory Kit | Kenney (kenney.nl) | https://kenney.nl/assets/factory-kit |

## Modifications

Every `.glb` was processed with `@gltf-transform` (prune + dedup) before shipping:

- The original colormap PNG is embedded in each GLB, so there are no external texture files.
- `mini/` keeps only the `idle`, `sprint`, `emote-yes` and `die` animation clips.
- Character models: hero = `character-robot`; crowd = `character-worker`, `character-male-a..d`, `character-female-a..c`.
- Kit models (`tower`, `space`, `factory`) are merged at runtime into single meshes for the scrolling corridor and composed into the PROD boss tower.

## Fonts

`assets/fonts/` holds variable web fonts under the SIL Open Font License 1.1:

- **Bricolage Grotesque** — Mathieu Triay (https://fonts.google.com/specimen/Bricolage+Grotesque)
- **Instrument Sans** — Rodrigo Fuenzalida, Jordan Egstad (https://fonts.google.com/specimen/Instrument+Sans)
