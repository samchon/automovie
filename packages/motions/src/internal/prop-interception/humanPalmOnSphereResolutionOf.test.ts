import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanPalmOnSphereResolutionOf } from "./humanPalmOnSphereResolutionOf";

describe("humanPalmOnSphereResolutionOf", () => {
  test("turns the 1 mm arm tolerance into the arc angle it spans on the sphere", () => {
    // 1 mm on a 0.1 m radius subtends 0.01 rad.
    assert.ok(Math.abs(humanPalmOnSphereResolutionOf(0.1) - (0.01 * 180) / Math.PI) < 1e-12);
  });

  test("halves the angle when the radius doubles", () => {
    for (const radius of [0.03, 0.11, 0.5])
      assert.ok(
        Math.abs(humanPalmOnSphereResolutionOf(radius) / humanPalmOnSphereResolutionOf(2 * radius) - 2) < 1e-12,
        `radius ${radius}`,
      );
  });
});
