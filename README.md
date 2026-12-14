# Aurora Icehole — one night on the frozen lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/flantofun/aurora-icehole-fishing-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/flantofun/aurora-icehole-fishing-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A side-view ice-fishing night: aurora overhead, the whole underwater
world visible beneath the ice, and one legend — the Moon Sturgeon —
that only stirs at Aurora Peak over the Deep Crack. Fish from 17:00
dusk to 07:00 dawn, chain a combo streak, fill the seven-species
album, spend the haul on gear — and be on deep water at 01:00 when
the **Aurora Storm** hits: rare fish rise, bites come fast, and every
landed fish pays double until 02:30.

## How to play

Open `game/index.html` in a desktop browser — fully offline, no build.

- **HOLD SPACE** (or mouse) to charge a cast; release to drop the bait.
  Deeper throws reach bigger fish; a long rod throws deeper still.
- **TAP SPACE** to jig the bait and draw a curious fish in. Nibbles dip
  the bobber — when it drowns and the **!** flashes, strike fast (you get a full second).
- **The fight is a tension read**: hold to reel, but when the fish
  surges (red glow, line screaming) you must release or the line snaps.
  Slack line for too long and it shakes free.
- **1 / 2 / 3** switch ice holes: Reed Shallows (perch, trout),
  Sunken Pine (pike, burbot), Deep Crack (sturgeon, the legend).
  Dusk, deep night, aurora peak and pre-dawn each change who bites.
- **B** opens the gear shop: Glow Lure, Braided Line, Long Rod,
  Warm Mittens, Aurora Lantern, and repeatable Chum Buckets — every
  purchase changes the fishing.
- Seven species with distinct silhouettes, weights, prices and fights;
  the catch log, tonight's total and the species album (lit silhouettes
  as each species lands) are always on screen.
- **Combo streaks**: consecutive landed fish pay 1.25x / 1.4x / 1.5x;
  a snapped line or an escape breaks the streak. Stack a x5 combo into
  the Aurora Storm and the legend pays triple — trophy and legend
  catches get a full celebration card with the payout breakdown.
- Dawn grades the night S/A/B/C/D. `X` recast, `P` pause, `M` mute,
  `R` another night.

## Layout

- `game/src/species.js` — the seven fish: shape, size, price, fight
- `game/src/lake.js` — three ice holes, four watches, bite tables
- `game/src/state.js` — cast, jig, hook window, tension, shop, grading
- `game/src/render.js` — aurora sky, ice cross-section, HUD, catch log
- `game/src/input.js` — keyboard/mouse translation
- `game/src/audio.js` — WebAudio synth, no audio files
- `game/src/screenshot-poses.js` — deterministic screenshot poses
- `game/src/main.js` — boot, loop, event wiring
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes dossier
- `serve.ts` — local preview on localhost:8080

Built for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
MIT licensed.
