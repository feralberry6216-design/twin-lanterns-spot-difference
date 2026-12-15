# Twin Lanterns — a spot-the-difference stroll

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/feralberry6216-design/twin-lanterns-spot-difference/rank.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/feralberry6216-design/twin-lanterns-spot-difference/reward.svg)](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)

Two pictures hang side by side in every scene — nearly twins, never quite.
**Twin Lanterns** is a complete spot-the-difference game in four hand-painted
(by code) scenes: a lantern market at dusk, an observatory terrace, a
glasshouse garden, and a harbour at dawn. Every picture is drawn
procedurally on canvas — there are no image or audio assets at all — and the
second picture quietly changes 8–10 things: a cat slips away, a planet loses
its ring, a sunflower vanishes, a lighthouse beam goes out.

![The Lantern Market, mid-game](screenshots/1-cover.jpg)

## How to play

- **Click a difference in either picture.** Gold rings mark it on both, and
  the big counter in the header counts down what remains.
- **Wrong clicks** cost 5 seconds and 40 points, and break your streak.
- **Streaks pay**: consecutive finds score 100, 120, 140 … up to 260.
- **Hints** (H or the Hint button, 3 per scene) make the lanterns glow
  around one unfound difference, for 150 points.
- **Keyboard**: arrow keys move the blue ring, Space marks, P pauses,
  R restarts the scene, M mutes. Enter advances through menus.
- Clear a scene before its timer runs out; leftover time pays 5 points a
  second, and clean, quick play earns up to three stars per scene.
  Progress, stars, best score and mute preference persist in localStorage.

## Scenes

| Scene | Differences | Time |
| --- | ---: | ---: |
| The Lantern Market | 8 | 2:50 |
| The Observatory Terrace | 8 | 3:00 |
| The Glasshouse Garden | 9 | 3:10 |
| The Harbour at Dawn | 10 | 3:20 |

## Run it

Static files, no build step, no network requests — serve `game/` with any
static server, or use the bundled one:

```sh
node serve.ts          # then open http://localhost:8080
```

Screenshot setups are deterministic: `?shot=cover|observatory|glasshouse|harbour|title|complete`
renders a frozen mid-game state, which is how `screenshots/` was made
(`node take-shots.mjs`, headless Chromium at 1280×800).

## Layout

- `game/index.html`, `game/style.css` — the shell
- `game/src/main.js` — game state, canvas UI, input, particles, WebAudio synth sound
- `game/src/scenes.js` — the four pictures and their difference definitions
- `game/src/art.js` — procedural painters (lanterns, cats, telescopes, boats…)
- `game/src/logic.js` — pure rules: hit-testing, scoring, stars (unit-tested)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `test.mjs` — logic and scene-data tests (`node test.mjs`)

## Verify

```sh
node test.mjs
MAKEFUN_OUTPUT_DIR=/tmp/twin-lanterns-out node main.ts
```

MIT licensed; see `LICENSE`. Entered in make.fun's
[best spot the difference game](https://make.fun/competitions/best-spot-the-difference-game-20261215-0400)
competition.
