# V-FORMATION — Migrasi Bangau

![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/Siriusbounty/v-formation-migrasi-bangau/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/Siriusbounty/v-formation-migrasi-bangau/reward.svg)

Entry for the [make.fun](https://make.fun/c/best-flight-game-20261220-1200) best flight game competition.

You lead a V-formation of nine cranes on migration. The leader pays full
price for the wind while followers recover in the slipstream — rotate the
leader (R) before it tires, thread the golden wind rings, cross the storm
corridor with gentle turns, then slow down and land the whole flock on the
destination lake.

## Play

Open `game/index.html` in a desktop browser (no network, no build step), or
serve the folder with any static server.

- Arrow keys / WASD / mouse — steer, climb, descend
- Shift — strong wingbeats (throttle) · Space — flap burst
- R — rotate the formation leader · P — pause · M — mute

## Layout

- `game/index.html` + `game/js/` — the game (terrain, flock, missions, HUD,
  procedural audio, main loop), plain canvas 2D, no libraries
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (`?shot=1..4` poses each scene)
