import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";
import { AutoMoviePhysicsFlightTiming } from "./AutoMoviePhysicsFlightTiming";

describe("The time of a flight", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const at = (x: number, y: number): IAutoMovieStagedCurve => ({
    kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(x, 0, 0, 0, y, 0, 0, 0, 0, 0, 0, 0),
  });
  const time = (mass: number, wishes: readonly AutoMoviePhysicsFlight.IWish[]): AutoMoviePhysicsFlightTiming.ITime => {
    const result = AutoMoviePhysicsFlightTiming.time({
      body: { body: 0, mass, solids: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(1, 1, 1, 0, 0, 0), inner: zero }] },
      gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      start: { place: zero, attitude: { x: 0, y: 0, z: 0, w: 1 }, velocity: null, turning: null }, wishes, outside: null, begins: 0,
    });
    assert.ok(result.success);
    return result.value;
  };

  test("a height fixes it for every weight", (): void => {
    for (const mass of [0.01, 900]) {
      const { least, most, prefers } = time(mass, [{ type: "height", statement: 1, above: 1.22625 }, { type: "place", statement: 2, second: null, at: at(3, 0) }]);
      for (const value of [least, most, prefers]) assert.ok(Math.abs(value - 1) < 1e-6);
    }
  });

  test("a place alone prefers the slowest begin", (): void => {
    // Over 4 metres on one level it leaves at 45 degrees with sqrt(4 * 9.81).
    const { prefers } = time(2, [{ type: "place", statement: 2, second: null, at: at(4, 0) }]);
    assert.ok(Math.abs(prefers - Math.sqrt((2 * 4) / 9.81)) < 1e-6);
  });
});
