import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { addHumanSpineFlexion } from "./addHumanSpineFlexion";

const STILL: IAutoMovieMotionHumanPosture = {
  root: { x: 2, y: 0, z: 3 },
  yaw: 90,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

describe("spine flexion", () => {
  it("starts at neutral when the pose leaves the spine unset", () => {
    assert.deepEqual(addHumanSpineFlexion(STILL, 12).joints.spine, [12, 0, 0]);
    assert.equal(STILL.joints.spine, undefined);
  });

  it("changes only the spine flexion of the copied posture", () => {
    const start: IAutoMovieMotionHumanPosture = {
      ...STILL,
      joints: { spine: [10, 20, 30], head: [1, 2, 3] },
    };
    const extended = addHumanSpineFlexion(start, -6);
    assert.deepEqual(extended.joints.spine, [4, 20, 30]);
    assert.deepEqual(start.joints.spine, [10, 20, 30]);
    assert.equal(extended.joints.head, start.joints.head);
    assert.equal(extended.root, start.root);
    assert.equal(extended.yaw, start.yaw);
  });
});
