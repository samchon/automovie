import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";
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

test("each aim still meets its point and its own condition through still air", () => {
  // A shuttlecock falls at 6.8 m/s at most.
  const drag = { mass: 0.005, coefficient: 1, area: (2 * 0.005 * Gravity.STANDARD) / (AIR_DENSITY * 6.8 ** 2) };
  const timed = solveAimedLaunch(origin, { point, duration: 0.8 }, drag);
  const elevated = solveAimedLaunch(origin, { type: "angle", point, elevation: 40 }, drag);
  const low = solveAimedLaunch(origin, { type: "speed", point, speed: 20 }, drag);
  const high = solveAimedLaunch(origin, { type: "speed", point, speed: 20, arc: "high" }, drag);
  assert.ok(timed && elevated && low && high);
  function miss(velocity: typeof origin): number {
    const flight = prepareProjectileDragFlight({ origin, velocity, gravity: Gravity.down(), drag }, 4);
    let least: number = Infinity;
    for (let i: number = 0; i <= 4000; ++i) {
      const { position } = flight.at(i / 1000);
      least = Math.min(least, Math.hypot(position.x - point.x, position.y - point.y, position.z - point.z));
    }
    return least;
  }
  // One millisecond of the scan at 20 m/s leaves 10 mm beside the millimetre of the launch.
  for (const velocity of [timed, elevated, low, high]) assert.ok(miss(velocity) <= 0.011);
  const landed = prepareProjectileDragFlight({ origin, velocity: timed, gravity: Gravity.down(), drag }, 1).at(0.8);
  assert.ok(vclose(landed.position, point, 1e-3));
  assert.ok(nclose(Math.atan2(elevated.y, Math.hypot(elevated.x, elevated.z)), (40 * Math.PI) / 180, 1e-12));
  assert.ok(nclose(Math.hypot(low.x, low.y, low.z), 20, 1e-9));
  assert.ok(nclose(Math.hypot(high.x, high.y, high.z), 20, 1e-9));
  assert.ok(low.y < high.y);
  // The same speed without drag reaches 40 m. The shuttle stops long before.
  assert.equal(solveAimedLaunch(origin, { type: "speed", point: { x: 32, y: 3, z: 4 }, speed: 20 }, drag), null);
});

test("a drawn point replaces the nominal one only where the elevation reaches it", () => {
  const drawn = { x: 5.2, y: 3.1, z: 8 };
  const above = { x: 5, y: 30, z: 8 };
  const aim = { type: "angle", elevation: 45 } as const;
  assert.deepEqual(solveAimedLaunch(origin, { ...aim, point, scattered: drawn }), solveAimedLaunch(origin, { ...aim, point: drawn }));
  assert.deepEqual(solveAimedLaunch(origin, { ...aim, point, scattered: above }), solveAimedLaunch(origin, { ...aim, point }));
});

test("an unattainable pass never substitutes another arc or a different speed", () => {
  assert.equal(solveAimedLaunch(origin, { type: "speed", point, speed: 1 }), null);
  assert.equal(solveAimedLaunch(origin, { type: "angle", point, elevation: 0 }), null);
  assert.equal(solveAimedLaunch(origin, { point, duration: 0 }), null);
});
