// Emberwing logic tests: extracts the pure-logic script block from game/index.html
// and exercises it headlessly. Run: node logic-test.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "game", "index.html"), "utf8");
const match = html.match(/<script id="emberwing-logic">([\s\S]*?)<\/script>/);
if (!match) { console.error("FAIL logic block not found"); process.exit(1); }
const moduleShim = { exports: {} };
new Function("module", match[1])(moduleShim);
const L = moduleShim.exports;

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log("ok   " + name); }
  else { failed++; console.log("FAIL " + name); }
}
function near(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-6); }

// --- helpers & world ---
check("clamp bounds values", L.clamp(5, 0, 3) === 3 && L.clamp(-2, 0, 3) === 0 && L.clamp(2, 0, 3) === 2);
check("lerp midpoint", near(L.lerp(10, 20, 0.5), 15));
check("wrapAngle wraps past pi", near(L.wrapAngle(Math.PI * 1.5), -Math.PI / 2, 1e-9));
check("seeded rng is deterministic", L.makeRng(42)() === L.makeRng(42)());
check("terrain is high on a volcano peak", L.terrainHeight(-180, 60) > 200);
check("terrain is below sea far from islands", L.terrainHeight(0, -1400) < 0);
check("forward vector points -z at yaw 0", near(L.forwardVector(0, 0).z, -1) && near(L.forwardVector(0, 0).x, 0));
check("heading degrees normalize", near(L.headingDegrees(-Math.PI / 2), 270, 1e-9));

// --- course generation ---
const c0 = L.buildCourse(0), c2 = L.buildCourse(2);
check("segment 1 has 6 rings", c0.rings.length === 6);
check("segment 3 has 10 rings and smaller radius", c2.rings.length === 10 && c2.rings[0].r < c0.rings[0].r);
check("courses are deterministic", JSON.stringify(L.buildCourse(1).rings) === JSON.stringify(L.buildCourse(1).rings));
check("rings sit above terrain", c0.rings.every(r => r.y > Math.max(L.terrainHeight(r.x, r.z), 0) + 40));
check("later segments have more hazards", c2.rocks.length > c0.rocks.length && c2.ash.length > c0.ash.length);
check("thermals exist over volcanoes", c0.thermals.length === L.VOLCANOES.length);

// --- ring crossing & scoring ---
const ring = { x: 0, y: 300, z: 0, r: 30, yaw: 0, passed: false };
const centre = L.ringCrossing({ x: 0, y: 300, z: 40 }, { x: 0, y: 300, z: -40 }, ring);
check("crossing the centre hits and is perfect", centre.hit && centre.perfect && centre.offset < 1);
const edge = L.ringCrossing({ x: 24, y: 300, z: 40 }, { x: 24, y: 300, z: -40 }, ring);
check("crossing near the rim hits but is not perfect", edge.hit && !edge.perfect);
const wide = L.ringCrossing({ x: 60, y: 300, z: 40 }, { x: 60, y: 300, z: -40 }, ring);
check("crossing wide of the ring misses", wide && !wide.hit);
check("no crossing when staying on one side", L.ringCrossing({ x: 0, y: 300, z: 40 }, { x: 0, y: 300, z: 20 }, ring) === null);
check("perfect ring scores more than a plain ring", L.scoreForRing(true, 0) > L.scoreForRing(false, 0));
check("later segments score more per ring", L.scoreForRing(false, 2) > L.scoreForRing(false, 0));

// --- flight physics ---
const st = L.createFlightState(0);
const startPos = { ...st.pos };
for (let i = 0; i < 60; i++) L.stepFlight(st, { pitch: 0, roll: 0, boost: false, brake: false }, 1 / 60);
check("glider moves forward under power", L.dist3(st.pos, startPos) > 40);
check("cruise speed stays in a sane band", st.speed > 40 && st.speed < 90);
const stBoost = L.createFlightState(0);
for (let i = 0; i < 180; i++) L.stepFlight(stBoost, { pitch: 0, roll: 0, boost: true, brake: false }, 1 / 60);
check("boost raises speed well above cruise", stBoost.speed > 95);
const stBrake = L.createFlightState(0);
for (let i = 0; i < 180; i++) L.stepFlight(stBrake, { pitch: 0, roll: 0, boost: false, brake: true }, 1 / 60);
check("brake slows the glider", stBrake.speed < 50);
const stRoll = L.createFlightState(0); const yaw0 = stRoll.yaw;
for (let i = 0; i < 90; i++) L.stepFlight(stRoll, { pitch: 0, roll: 1, boost: false, brake: false }, 1 / 60);
check("banking right turns the glider", L.wrapAngle(stRoll.yaw - yaw0) > 0.25 && stRoll.roll > 0.5);
const stClimb = L.createFlightState(0); const y0 = stClimb.pos.y;
for (let i = 0; i < 60; i++) L.stepFlight(stClimb, { pitch: 1, roll: 0, boost: true, brake: false }, 1 / 60);
check("pitching up gains altitude", stClimb.pos.y > y0 + 15);
check("time counts down", st.timeLeft < L.SEGMENTS[0].timeLimit && st.elapsed > 0.9);

// --- thermals, ash, heat, wind ---
check("thermal lift is strong over a crater", L.thermalLiftAt(c0, { x: -180, y: 400, z: 60 }) > 15);
check("no thermal lift far from volcanoes", L.thermalLiftAt(c0, { x: 0, y: 400, z: -1300 }) === 0);
const ashCol = c0.ash[0];
check("ash detection inside a column", L.ashAt(c0, { x: ashCol.x, y: 200, z: ashCol.z }) === true);
check("ash detection clear outside columns", L.ashAt(c0, { x: 0, y: 200, z: -1300 }) === false);
check("wind shear grows with segment", Math.abs(L.windShear(2, 3, 300).x) + Math.abs(L.windShear(2, 3, 300).z) >= 0
  && L.SEGMENTS[2].wind > L.SEGMENTS[0].wind);
const stHeat = L.createFlightState(0);
stHeat.pos = { x: ashCol.x, y: 200, z: ashCol.z }; const heat0 = stHeat.heat;
for (let i = 0; i < 60; i++) L.stepFlight(stHeat, { pitch: 0, roll: 0, boost: false, brake: false }, 1 / 60);
check("flying in ash raises heat", stHeat.heat > heat0);

// --- collisions, embers, damage ---
const stHit = L.createFlightState(0);
check("collision damages hull", L.applyCollision(stHit, 14, "rock") && stHit.hull === 86);
check("invulnerability blocks immediate re-damage", L.applyCollision(stHit, 14, "rock") === false && stHit.hull === 86);
const stDead = L.createFlightState(0);
L.applyCollision(stDead, 200, "terrain");
check("hull reaching zero means defeat", stDead.hull === 0 && stDead.phase === "defeat");
const stEmber = L.createFlightState(0); stEmber.heat = 50; stEmber.hull = 90;
const ember = { x: 0, y: 0, z: 0, taken: false };
check("collecting an ember scores and cools", L.collectEmber(stEmber, ember) === 75
  && stEmber.score === 75 && stEmber.heat < 50 && stEmber.hull === 92);
check("an ember cannot be collected twice", L.collectEmber(stEmber, ember) === 0 && stEmber.score === 75);

// --- segment flow & win/lose ---
const stFlow = L.createFlightState(0);
check("segment not complete with rings remaining", L.segmentComplete(stFlow) === false);
check("advance refuses an incomplete segment", L.advanceSegment(stFlow) === null);
stFlow.course.rings.forEach(r => { r.passed = true; });
stFlow.ringsPassed = stFlow.course.rings.length;
check("segment completes when all rings pass", L.segmentComplete(stFlow) === true);
check("segment bonus rewards time and hull", L.segmentBonus(stFlow) > 0);
const scoreBefore = stFlow.score;
check("advancing moves to segment 2 with bonus banked",
  L.advanceSegment(stFlow) === "next" && stFlow.segment === 1 && stFlow.score > scoreBefore && stFlow.phase === "flying");
const stFinal = L.createFlightState(2);
stFinal.course.rings.forEach(r => { r.passed = true; });
stFinal.ringsPassed = stFinal.course.rings.length;
check("clearing the final segment wins", L.advanceSegment(stFinal) === "victory" && stFinal.phase === "victory");
const stTimeout = L.createFlightState(0); stTimeout.timeLeft = 0.01;
L.stepFlight(stTimeout, { pitch: 0, roll: 0, boost: false, brake: false }, 0.05);
check("running out of time means defeat", stTimeout.phase === "defeat" && stTimeout.lastEvent === "timeout");
const stRingRun = L.createFlightState(0);
const first = L.nextRing(stRingRun);
const fwd = L.forwardVector(first.yaw, 0);
stRingRun.pos = { x: first.x - fwd.x * 30, y: first.y, z: first.z - fwd.z * 30 };
stRingRun.yaw = first.yaw; stRingRun.speed = 90;
for (let i = 0; i < 40 && stRingRun.ringsPassed === 0; i++)
  L.stepFlight(stRingRun, { pitch: 0, roll: 0, boost: false, brake: false }, 1 / 60);
check("flying through the next ring registers a pass and score",
  stRingRun.ringsPassed === 1 && stRingRun.score >= 200 && first.passed === true);
check("nextRing advances after a pass", L.nextRing(stRingRun) === stRingRun.course.rings[1]);

// --- bounds, cooling, and carry-over between segments ---
const stBounds = L.createFlightState(0);
stBounds.pos = { x: 1240, y: 690, z: -1240 }; stBounds.yaw = Math.PI / 4; stBounds.speed = 130;
for (let i = 0; i < 240; i++) L.stepFlight(stBounds, { pitch: 1, roll: 0, boost: true, brake: false }, 1 / 60);
check("flight stays inside the world bounds",
  Math.abs(stBounds.pos.x) <= 1250 && Math.abs(stBounds.pos.z) <= 1250 && stBounds.pos.y <= 700);
const stCool = L.createFlightState(0); stCool.heat = 80;
stCool.pos = { x: 0, y: 520, z: -1200 };
for (let i = 0; i < 120; i++) L.stepFlight(stCool, { pitch: 0, roll: 0, boost: false, brake: false }, 1 / 60);
check("clean high air cools the wing", stCool.heat < 65);
const stCarry = L.createFlightState(1, { hull: 55, score: 2000, embersCollected: 9 });
check("segment carry-over keeps hull, score, embers",
  stCarry.hull === 55 && stCarry.score === 2000 && stCarry.embersCollected === 9 && stCarry.segment === 1);
check("every segment start is airborne and clear of terrain",
  [0, 1, 2].every(i => { const s = L.createFlightState(i);
    return s.pos.y > Math.max(L.terrainHeight(s.pos.x, s.pos.z), 0) + 100; }));

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed === 0 ? 0 : 1);
