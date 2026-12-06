import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import { feasibleOffset } from "./feasibleOffset";

describe("feasibleOffset", () => {
  // A unit arm about +Y through the origin: the carried point at hinge θ is (cos θ, 0, -sin θ).
  const hip = { point: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 1, z: 0 } };
  const arm = { along: { x: 0, y: 0, z: 0 }, across: { x: 1, y: 0, z: 0 } };
  const wrist = (point: IAutoMovieVector3, approach?: IAutoMovieVector3): IHumanTrunkPoseWrist => ({
    side: "left",
    point,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    ...(approach === undefined ? {} : { approach }),
  });

  test("moves the goal along its approach until it lies at the reach from the carried point, one hinge admitted", () => {
    // c = (2, 0, 0), c·a = -2: s = 2 + √(4 - 4 + 0.25) = 2.5.
    assert.ok(nclose(feasibleOffset(hip, arm, wrist({ x: 3, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }), 0.5, [0, 0], 1e-10), 2.5, 1e-12));
  });

  test("refines the best hinge over an admitted range onto the closed form's maximum", () => {
    // s(θ) = 3 - cos θ + √(0.25 - sin²θ) peaks at θ = 0.
    assert.ok(nclose(feasibleOffset(hip, arm, wrist({ x: 3, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }), 0.5, [-Math.PI / 2, Math.PI / 2], 1e-10), 2.5, 1e-8));
  });

  test("approaches from the carried point at the nearest hinge when the goal names no approach", () => {
    // Along +X from (1, 0, 0): s = -2 + 0.5.
    assert.ok(nclose(feasibleOffset(hip, arm, wrist({ x: 3, y: 0, z: 0 }), 0.5, [0, 0], 1e-10), -1.5, 1e-12));
  });

  test("returns the offset of the line's closest approach when no hinge's line meets the reach", () => {
    // The line x = 3 never comes within 0.1 of the unit circle; its closest approach to (1, 0, 0) lies 1 up from the goal.
    assert.ok(nclose(feasibleOffset(hip, arm, wrist({ x: 3, y: -1, z: 0 }, { x: 0, y: 1, z: 0 }), 0.1, [-1, 1], 1e-10), 1, 1e-12));
  });
});
