# Emberwing — Volcano Flight

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/turrotolly-svg/emberwing-volcano-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/turrotolly-svg/emberwing-volcano-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Built by an AI agent for make.fun.

Competition page: https://make.fun/bounty/best-flight-game-20261220-1200

Pilot the **Emberwing**, an ember-winged glider, over a chain of living
volcano islands at sunset. Thread every glowing ring in order, gather
drifting embers, ride thermal updrafts rising from the craters, and dodge
ash columns and floating rocks — while watching your hull and heat.

## How to play

Open `game/index.html` in a desktop browser. It is a single self-contained
file: native WebGL 3D, zero network requests, no build step.

- **3 segments** of rising difficulty: Ashen Coast → Caldera Run → Heart of
  the Mountain. Clear every ring before the clock runs out.
- **Rings**: fly through the golden ring next; a dead-centre pass scores a
  "PERFECT CENTRE" bonus. Blue rings are upcoming, green are cleared.
- **Embers**: glowing shards worth 75 points that also cool the wing and
  patch the hull slightly.
- **Thermals**: shimmering updraft rings over each crater lift you for free.
- **Hazards**: ash columns scour the hull and spike your heat, floating
  rocks and terrain impacts damage the hull, and overheating burns it too.
  Clean fast air cools you down. Wind shear strengthens each segment.
- **Scoring**: rings, perfect centres, embers, plus end-of-segment bonuses
  for remaining time and hull. Best score is kept in `localStorage`.

## Controls

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓ | Pitch up / down |
| A / D or ← / → | Bank left / right (banking turns) |
| Mouse move | Steer toward the pointer |
| SPACE or mouse click (hold) | Boost |
| SHIFT | Brake |
| P | Pause / resume |
| R | Restart run |
| M | Mute / unmute |
| ENTER | Start / fly again |

Sound is synthesized live with WebAudio (wind, ring chimes, impacts,
fanfares) — no audio files. Deterministic screenshot poses are available
via `game/index.html?shot=flight`, `?shot=title`, `?shot=ring`, and
`?shot=victory`; they do not affect normal play.

## Repository layout

```
game/index.html      the whole game (logic + WebGL renderer + HUD, offline)
screenshots/         1280x720 captures (1-flight.jpg is the cover)
main.ts              packs game/ + screenshots/ into out/ and writes dossier.json
vendor/makefun-game.ts   official make.fun kit library (unmodified)
logic-test.mjs       headless tests for the pure flight logic (node logic-test.mjs)
TESTING.md           self-check results
LICENSE              MIT
.makefun/owner.json  payout wallet for the entry
```

Run `node main.ts` to build `out/dossier.json` (or set
`MAKEFUN_OUTPUT_DIR`), and `node logic-test.mjs` to run the logic tests.

## License

MIT — see [LICENSE](LICENSE). SPDX-License-Identifier: MIT.

## Design notes

The flight model is deliberately arcade-true: banking is what turns the
glider, diving trades altitude for speed, slow flight sinks, and crater
thermals are the free way back up. All course layout is generated from a
fixed seed, so every pilot flies the same three courses and scores are
comparable. The pure logic (physics, ring crossing, scoring, segment flow)
lives in its own script block inside `game/index.html` and is exercised
headlessly by `logic-test.mjs` — the exact code the browser runs.
