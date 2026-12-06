import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanRangeConstraintOf } from "./humanRangeConstraintOf";

const OWN: IAutoMovieJointConstraint = {
  ...AutoMovieEngineDefaultHumanoidRom.rightLowerArm!,
  flexion: { min: -30, max: 150 },
};

test("keeps the rig's own constraint over the default range", () => {
  assert.equal(humanRangeConstraintOf({ bone: "rightLowerArm", constraint: OWN }), OWN);
});

test("falls back to the default humanoid range of the bone", () => {
  assert.equal(
    humanRangeConstraintOf({ bone: "rightLowerArm", constraint: null }),
    AutoMovieEngineDefaultHumanoidRom.rightLowerArm,
  );
});

test("has no constraint for a bone the default ranges leave free", () => {
  // The hips are the root: the default humanoid ranges list no joint for them.
  assert.equal(humanRangeConstraintOf({ bone: "hips", constraint: null }), null);
});
