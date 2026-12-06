import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanCustodyAngled } from "./humanCustodyAngled";

const G: number = 9.81;
const ORIGIN = { x: 0, y: 1, z: 0 };

/** The height a drag-free flight from the origin reaches over the target. */
function heightOver(velocity: { x: number; y: number; z: number }, target: { x: number; z: number }): number {
  const run: number = Math.hypot(target.x - ORIGIN.x, target.z - ORIGIN.z);
  const t: number = run / Math.hypot(velocity.x, velocity.z);
  return ORIGIN.y + velocity.y * t - (G * t * t) / 2;
}

describe("humanCustodyAngled", () => {
  test("launches at the elevation on a flight through the target", () => {
    const flights: readonly (readonly [target: IAutoMovieVector3, elevation: number])[] = [
      [{ x: 4, y: 1, z: 0 }, 45],
      [{ x: 3, y: 2.5, z: -4 }, 60],
      [{ x: -2, y: 0, z: 1 }, 10],
    ];
    for (const [target, elevation] of flights) {
      const velocity = humanCustodyAngled(ORIGIN, target, elevation, G)!;
      assert.ok(Math.abs(heightOver(velocity, target) - target.y) < 1e-9, `elevation ${elevation}`);
      const pitch: number = (Math.atan2(velocity.y, Math.hypot(velocity.x, velocity.z)) * 180) / Math.PI;
      assert.ok(Math.abs(pitch - elevation) < 1e-9);
    }
  });

  test("reaches level ground at 45 degrees with the range formula's speed sqrt(g R)", () => {
    const velocity = humanCustodyAngled(ORIGIN, { x: 5, y: 1, z: 0 }, 45, G)!;
    assert.ok(Math.abs(Math.hypot(velocity.x, velocity.y, velocity.z) - Math.sqrt(G * 5)) < 1e-12);
  });

  test("refuses an elevation at or below the line to the target, a vertical one and a target overhead", () => {
    // The line to (1, 2, 0) rises at 45 degrees.
    assert.equal(humanCustodyAngled(ORIGIN, { x: 1, y: 2, z: 0 }, 45, G), undefined);
    assert.equal(humanCustodyAngled(ORIGIN, { x: 1, y: 1, z: 0 }, 90, G), undefined);
    assert.equal(humanCustodyAngled(ORIGIN, { x: 0, y: 0, z: 0 }, 60, G), undefined);
  });
});
