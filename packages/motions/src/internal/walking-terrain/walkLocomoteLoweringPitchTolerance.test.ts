import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { walkLocomoteLoweringPitchTolerance } from "./walkLocomoteLoweringPitchTolerance";

describe("walkLocomoteLoweringPitchTolerance", () => {
  test("converts the 1 mm lowering tolerance into degrees over the foot length", () => {
    // 0.001 m / 0.25 m = 0.004 rad = 0.72 / pi degrees; doubling foot length halves the angle.
    assert.ok(
      nclose(walkLocomoteLoweringPitchTolerance(0.25), 0.72 / Math.PI, 1e-12),
    );
    assert.ok(
      nclose(
        walkLocomoteLoweringPitchTolerance(0.5) * 2,
        walkLocomoteLoweringPitchTolerance(0.25),
        1e-15,
      ),
    );
  });
});
