import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { HUMAN_ARM_PLANNED_PEAK } from "../arm-pose-planning/HUMAN_ARM_PLANNED_PEAK";
import { straight } from "./straight";

describe("straight", () => {
  test("takes 1.875 stretches over the peak speed, the minimum-jerk duration", () => {
    // A minimum-jerk stretch L in T peaks at 1.875 L / T (Flash and Hogan 1985).
    assert.ok(Math.abs(straight(HUMAN_ARM_PLANNED_PEAK) - 1.875) < 1e-15);
    assert.ok(Math.abs(straight(2 * HUMAN_ARM_PLANNED_PEAK) - 3.75) < 1e-15);
    assert.equal(straight(0), 0);
  });
});
