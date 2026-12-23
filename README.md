# Sunset Kart GP — kart-racer-20261223

Entry for the make.fun best kart racer game bounty, round
`best-kart-racer-game-20261222-1600`: an original pseudo-3D kart racer
on the Dusk Valley Circuit at sunset. Eight racers, three laps, a
segment road with curves and hills, item boxes (Turbo / Aegis shield /
Comet star, comeback-weighted by position), banana peels that spin
you once, drift-boost charging, rubber-banding rivals, a start grid
with countdown, lap counter, live position, progress bar and a finish
standings screen. Arrow keys / WASD drive, Shift drifts, Space uses
the item.

[![Kart racer](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhr-ai/kart-racer-20261223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhr-ai/kart-racer-20261223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Bounty page: https://make.fun/bounty/best-kart-racer-game-20261222-1600

The game is static files under `game/` (no build step, no network):
serve the folder and open `index.html`. Source is split by job —
`game/src/track.js` (circuit), `karts.js` (rivals and AI),
`items.js` (pickups), `audio.js` (WebAudio), `render.js` (sunset
vista, road projection, HUD), `main.js` (race state and physics).
