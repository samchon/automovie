import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkStrideToesOf } from "./walkStrideToesOf";

test("reads the side's toe flexion and none where the posture omits it", () => {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { leftToes: [12, 0, 0] };
  assert.equal(walkStrideToesOf({ joints }, "left"), 12);
  assert.equal(walkStrideToesOf({ joints }, "right"), 0);
});
