import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./WALK_LOCOMOTE_LOWERING_TOLERANCE";
import { walkLocomoteLoweringPitchTolerance } from "./walkLocomoteLoweringPitchTolerance";

test("reads the lowering tolerance as the pitch it turns over a foot, degrees", () => {
  assert.equal(
    walkLocomoteLoweringPitchTolerance(0.25),
    (WALK_LOCOMOTE_LOWERING_TOLERANCE / 0.25) * (180 / Math.PI),
  );
  // A foot twice as long turns half the pitch.
  assert.ok(
    Math.abs(walkLocomoteLoweringPitchTolerance(0.5) * 2 - walkLocomoteLoweringPitchTolerance(0.25)) <= 1e-15,
  );
});
