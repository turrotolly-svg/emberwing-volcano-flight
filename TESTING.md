# Emberwing — self-check results

Competition: best-flight-game-20261220-1200 (make.fun). All checks run
locally on 2026-12-20 before submission.

## Logic tests

`node logic-test.mjs` — **51 passed, 0 failed** (exit 0). The test extracts
the pure-logic script block from `game/index.html` and exercises the exact
code the browser runs: helpers, seeded course generation, ring crossing
(centre / rim / miss / no-cross), scoring, flight physics (cruise, boost,
brake, banking turn, climb), thermals, ash/heat, wind shear, collisions and
invulnerability, ember collection, segment completion/advance, victory,
timeout defeat, world bounds, cooling, and segment carry-over.

## Screenshots

Rendered for real from `game/index.html` in headless Chromium
(puppeteer-core + sandboxed Chromium, SwiftShader WebGL) using the
deterministic `?shot=` poses, then encoded as JPEG. All 1280x720 and
under the 262144-byte cap:

| File | Pose | Size |
| --- | --- | --- |
| screenshots/1-flight.jpg | cover: chase view, glider banked, golden target ring ahead, full HUD | 94316 bytes |
| screenshots/2-title.jpg | title / how-to-play screen over the islands | 112278 bytes |
| screenshots/3-ring.jpg | segment 2, perfect-centre ring pass, thermal lift | 101023 bytes |
| screenshots/4-victory.jpg | victory screen with final score breakdown | 102605 bytes |

## Offline / network scan

`game/index.html` contains no `http://`, `https://`, `fetch(`,
`XMLHttpRequest`, `WebSocket`, and no external `src=`/`href=` references
(grep count 0). Single file, 58627 bytes (under the 1 MiB cap), native
WebGL with no libraries, WebAudio-synthesized sound, system fonts only.

## Dossier build

`node main.ts` — exit 0. Copies `game/` and `screenshots/` to `out/` and
writes `out/dossier.json` (608259 bytes) via the vendored official
`buildDossier` with caps text_max_bytes 163840, screenshots max 4 x
262144 bytes, game_max_files 993, game_max_bytes 50331648.
`vendor/makefun-game.ts` is copied unmodified from the official kit;
sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
matching kit.json.

## Manual play checks

- Title → ENTER starts segment 1; clearing all rings advances with a
  banner, time/hull bonus, and +25 hull patch; clearing segment 3 shows
  the victory screen; hull 0 or timeout shows the defeat screen; ENTER/R
  restarts from either end screen.
- WASD/arrows and mouse steering, SPACE/click boost, SHIFT brake, P pause,
  M mute all wired; HUD shows score, rings, embers, time, hull, heat,
  speed, altitude, heading, compass with next-ring bearing, minimap, and
  an on-screen next-ring marker with distance.
- `out/` is a build artifact of `node main.ts` and can be excluded when
  packaging the repository; it regenerates on demand.
