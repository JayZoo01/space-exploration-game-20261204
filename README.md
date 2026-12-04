[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/JayZoo01/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/JayZoo01/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starfall Survey

You are the survey ship *Wayfinder*, charting the unmapped Veridia Reach.
Every world out there has a name nobody knows yet, a resource figure, and a
story for the discovery log — but your tank is small, the star burns, and
the survey window is only 150 seconds a sector.

## The core idea

**Gravity is free. Thrust is not.** The star and every planet pull on your
ship, so a good pilot slingshots around worlds instead of burning fuel to
reach them. But surveying a world means lingering inside its ring while the
scan fills — fighting the very gravity that carried you there. Every route
is a decision: which worlds are worth the fuel, and which can wait?

## How to play

- **Fly** — WASD / arrow keys to thrust. The ship drifts with real inertia
  and real gravity: slingshot around planets to save fuel.
- **Survey** — hold inside a world's dashed ring until its scan reaches
  100%. Charted worlds pay survey credits and join the discovery log.
- **Scan pulse** — Space sends out a pulse that reveals hidden anomalies
  (derelict stations, alien monoliths, comet vaults) worth big bonuses.
- **Nav beacon** — click any world, station or anomaly to pin a beacon
  with a live distance readout.
- **Depots** — dock slow at a fuel depot to refuel and mend one hull point.
- **Hazards** — asteroids cost a hull point, the star's heat burns it, and
  running dry leaves you drifting. Three hull points per ship.
- **Sectors** — chart every world before the window closes (or run the
  clock out) to bank a sector bonus, then pick one of three upgrades
  (bigger tank, faster scanner, ion thrusters, plating, long-range ping)
  and push on to a harder, richer sector.
- **P** pause · **M** mute · **R** restart.

## Running it

Serve `game/` with any static server and open `index.html` in a desktop
browser — the game makes no network requests and needs no build step:

```
node serve.ts
```

then open http://localhost:8080

## Screenshot modes

For taking screenshots, the game accepts `?shot=title`, `?shot=cover`
(sector 2, mid-survey on the ringed giant), `?shot=play` or
`?shot=gameover`. Each scene plays the real rules forward from a fresh
sector with a simple autopilot, so every frame is a real render of the
game's own code and the same seed always gives the same frame.

## Files

- `game/index.html` — the page, a 1280×720 canvas and nothing else
- `game/src/config.js` — tuning, palette, planet and anomaly tables
- `game/src/random.js` — seeded random helpers
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — synthesized WebAudio sound effects and room tone
- `game/src/world.js` — sector generation: star, planets, anomalies, depots, asteroids
- `game/src/ship.js` — thrust, gravity, fuel, hull, collisions, docking
- `game/src/survey.js` — scanning, the discovery log, credits
- `game/src/render.js` — all canvas drawing: space, worlds, ship, HUD, screens
- `game/src/game.js` — state machine, clock, scoring, sectors, upgrades, loop
- `game/src/shots.js` — deterministic screenshot scenes and the autopilot
- `game/src/main.js` — entry point: canvas setup, shot mode or live loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
