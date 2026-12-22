import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { solveAimedLaunch } from "./solveAimedLaunch";

const origin = { x: 2, y: 3, z: 4 };
const point = { x: 5, y: 3, z: 8 };

test("time and elevation select the same launch at the same height", () => {
  const seconds: number = Math.sqrt(10 / Gravity.STANDARD);
  const timed = solveAimedLaunch(origin, { point, duration: seconds });
  const elevated = solveAimedLaunch(origin, { type: "angle", point, elevation: 45 });
  assert.ok(timed && elevated);
  assert.ok(vclose(timed, elevated, 1e-12));
  assert.ok(nclose(timed.y, Math.hypot(timed.x, timed.z), 1e-12));
});

test("the low and high arcs exchange horizontal and vertical speed on a level pass", () => {
  const low = solveAimedLaunch(origin, { type: "speed", point, speed: 10 });
  const high = solveAimedLaunch(origin, { type: "speed", point, speed: 10, arc: "high" });
  assert.ok(low && high && low.y < high.y);
  assert.ok(nclose(Math.hypot(low.x, low.y, low.z), 10, 1e-12));
  assert.ok(nclose(Math.hypot(high.x, high.y, high.z), 10, 1e-12));
  assert.ok(nclose(low.y, Math.hypot(high.x, high.z), 1e-12));
  assert.ok(nclose((2 * low.y * high.y) / Gravity.STANDARD, 5, 1e-12));
});

test("a throw at a speed back to its own place goes straight up", () => {
  for (const arc of ["low", "high"] as const)
    assert.ok(vclose(solveAimedLaunch(origin, { type: "speed", point: origin, speed: 6, arc })!, { x: 0, y: 6, z: 0 }, 1e-12));
});

test("an unattainable pass never substitutes another arc or a different speed", () => {
  assert.equal(solveAimedLaunch(origin, { type: "speed", point, speed: 1 }), null);
  assert.equal(solveAimedLaunch(origin, { type: "angle", point, elevation: 0 }), null);
  assert.equal(solveAimedLaunch(origin, { point, duration: 0 }), null);
});
