[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
![entry rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/matthewbrown19/starfall-survey/rank.svg)
![entry reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/matthewbrown19/starfall-survey/reward.svg)

# Starfall Survey

Pilot the Kestrel through a seeded star system. Each world holds a field observation, from a buried aurora to a pair of moons combing a giant's rings. Outer orbits pay more Data. Getting that Data back to Port Meridian with fuel to spare is the expedition.

## Launch

From this directory, run `node serve.ts` with Node 22.18 or later and open `http://localhost:8080` in desktop Chrome. The game also runs from an ordinary static server pointed at `game/`. All art, sound and system generation run locally.

Choose **Begin survey** or press **Enter**. The first system is seed 7. **Change system** advances the seed in the briefing. A URL such as `?seed=42` recreates that system, including the planets, finds, belts and their positions.

## Flying a survey

1. Follow the bearing on the waypoint card. Accelerate in short bursts, then release thrust to coast. Hold **Space** to send scanner pulses. A pulse reveals distant contacts and surveys nearby worlds. Crossing a world's dotted survey ring also completes its survey.
2. Each world holds one to three finds. A fuel cache tops up the tank, a chart fragment identifies the richest outstanding signal, and a hazard advisory marks an ion front. Crossing the front spends 12 seconds of survey time.
3. Open the chart to inspect yields and plot a course. It shows the fuel estimate for the leg to your target and for a second leg back to port. Coasting saves fuel. **Plot ice belt** selects the nearest scanned belt with fuel left. Brake to 69 u/s or slower near a rock and hold **E** to extract. A fast collision costs time.
4. Press **H** to point home. Release thrust or brake inside Meridian's docking ring at 77 u/s or slower. Docking fills the tank and banks all carried Data. You can leave and dock again.
5. The window lasts five minutes of flight time. Survey every world and dock to file early. At window close, your score includes all banked Data and half of carried Data. Running dry away from Meridian ends the flight adrift and the relay saves one quarter of carried Data. Your grade measures credited Data against the system's total yield.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Thrust in screen directions |
| Mouse | Aim the ship; hold the left button over space to thrust toward the pointer |
| Shift | Brake |
| Space, held | Repeat scanner pulses |
| E, held | Mine nearby ice at low speed |
| M or Tab | Open or close the chart, suspending flight and the clock |
| Map or roster click, or ↑ / ↓ on the chart | Set the waypoint |
| H | Plot a course to Port Meridian |
| P or Esc | Pause or resume. Esc also closes the chart |
| V | Toggle sound |
| R or Fly again on the report | Restart the same seed |

## Source map

| File | Job |
| --- | --- |
| `game/index.html` | Flight deck, briefing, chart, pause and debrief markup |
| `game/atlas.css` | Instrument layout, typography, responsive shell and panel styling |
| `game/mark.png` | Original orbital-mark favicon |
| `game/src/main.js` | Boot, screen transitions, resize handling and fixed-step flight loop |
| `game/src/config.js` | Mission, flight, scanning, risk and reward tuning |
| `game/src/random.js` | Seeded random streams, shuffling and repeatable noise fields |
| `game/src/world.js` | System construction, ship launch state and navigation targets |
| `game/src/ship.js` | Thrust, inertia, mining, pulse propagation, docking and fuel estimates |
| `game/src/input.js` | Held controls, mouse steering and flight-deck commands |
| `game/src/discoveries.js` | Field notes, survey payouts, effects, log and grading |
| `game/src/render.js` | Canvas starfield, illuminated planet surfaces, rings, ship, stations, belts and chart |
| `game/src/hud.js` | Live instruments, route planner, discovery banners and scrollable expedition archive |
| `game/src/audio.js` | Synthesized engine, scanner, discovery and docking sounds |
| `game/src/shots.js` | Reproducible flight, chart and report compositions using the game's survey and banking rules |
| `screenshots/` | Three 1280 × 800 JPEG captures from seed 7 |
| `serve.ts` | Local HTTP server for the static game |
| `main.ts` | Copies the game and captures into the output directory and builds the dossier |
| `vendor/makefun-game.ts` | Competition-provided dossier library |
| `LICENSE` | MIT license |
 
The three capture views use `?shot=survey&seed=7`, `?shot=chart&seed=7`, and `?shot=end&seed=7`. Each becomes stationary and sets `window.__shotReady` once painted. To build the hand-in, run `MAKEFUN_OUTPUT_DIR=out node main.ts` from this directory.
