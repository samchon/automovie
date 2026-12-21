import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";

test("a unit-frequency swing releases after a quarter cycle and reverses with the pivot", () => {
  const g: number = AutoMovieGeometryGravity.STANDARD;
  // Length g gives one radian per second. Fall for one second from g/2.
  const angle: number = 0.1;
  for (const sign of [1, -1]) {
    const flight = AutoMoviePhysicsBalance.harmonicRelease(sign * g * Math.sin(angle), g * Math.cos(angle), g / 2);
    // Absolute roundoff allowance for the trigonometric round trip, metres or seconds.
    assert.ok(nclose(flight.release, Math.PI / 2, 1e-12));
    assert.ok(nclose(flight.air, 1, 1e-12));
    assert.ok(nclose(flight.distance, sign * angle * g, 1e-12));
    assert.ok(nclose(flight.below, 1.5 * g, 1e-12));
  }
  assert.throws(() => AutoMoviePhysicsBalance.harmonicRelease(1, 0, 1), RangeError);
  assert.throws(() => AutoMoviePhysicsBalance.harmonicRelease(1, 1, -1), RangeError);
});
