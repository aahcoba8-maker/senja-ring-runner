# Senja Ring Runner

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/aahcoba8-maker/senja-ring-runner/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/aahcoba8-maker/senja-ring-runner/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A golden-hour flight game in one static page. You fly **SENJA-1**, a little
prop plane, in chase view over a sunset island — river valley, harbour town
with lit windows, windmills, a lighthouse sweeping its beam — threading nine
glowing rings in order, then landing on the lit runway before the fuel runs
dry.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No build step, no network, no assets: every pixel and sound is
procedural.

- **Mouse / A·D / ←·→** — bank and turn
- **Mouse / W·S / ↑·↓** — climb and dive (pull back to climb)
- **Space · Shift (or E · Q)** — throttle up · down
- **G** gear · **F** flaps · **Z/C** rudder
- **P** pause · **H** pilot notes · **M** mute · **R** restart

## The sortie

Bank-to-turn flight with stall, energy bleed in the climb, fuel that burns
faster at full throttle, and a landing graded on touchdown rate, alignment
and gear. The HUD carries a compass tape, lit speed/attitude/altitude
instruments, an island chart with the ring route, a throttle quadrant, and
stall / fuel / sink-rate warnings. Best sortie is saved locally.

## Layout

- `game/src/flight-model.js` — throttle, lift, stall, fuel, landing grades
- `game/src/terrain.js` — island heightfield, river, runway, town scatter
- `game/src/missions.js` — ring course, scoring, combos, best-sortie save
- `game/src/render.js` — chase camera, sunset scene, aircraft
- `game/src/hud.js` — instruments, minimap, warnings
- `game/src/overlays.js` — title, pilot notes, pause, results
- `game/src/audio.js` — procedural engine, wind, chimes
- `game/src/input.js` — keyboard + mouse stick
- `main.ts` — hand-in: stages `game/` + `screenshots/`, writes the dossier

MIT licensed.
