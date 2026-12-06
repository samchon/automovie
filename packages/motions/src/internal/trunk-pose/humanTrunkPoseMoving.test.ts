import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanTrunkPoseMoving } from "./humanTrunkPoseMoving";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

test("drops the still windows once the trunk hinges and keeps the plan itself otherwise", () => {
  const posture = (): IAutoMovieMotionHumanPosture => POSTURE;
  const base: IAutoMovieMotionHumanActionPlan = {
    end: 2,
    events: [],
    contacts: [],
    still: { start: 0, end: 2 },
    legsStill: { start: 0, end: 2 },
    posture,
  };
  assert.equal(humanTrunkPoseMoving(base, 0), base);
  assert.deepEqual(humanTrunkPoseMoving(base, 15), { end: 2, events: [], contacts: [], posture });
});
