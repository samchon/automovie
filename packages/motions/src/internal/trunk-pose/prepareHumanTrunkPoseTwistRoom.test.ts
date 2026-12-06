import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";
import { prepareHumanTrunkPoseTwistRoom } from "./prepareHumanTrunkPoseTwistRoom";

describe("prepareHumanTrunkPoseTwistRoom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { spine: [0, 0, 4], chest: [0, 0, -3] },
    limbs: {},
  };
  const spine = prepareHumanTrunkPoseRoom(body, "spine", 2);
  const chest = prepareHumanTrunkPoseRoom(body, "chest", 2);

  test("sums the twist room of the spinal joints that carry weight", () => {
    const both = prepareHumanTrunkPoseTwistRoom(body, { lumbar: 0.5, thoracic: 0.5, cervical: 0 });
    for (const sign of [1, -1]) assert.equal(both(posture, sign), spine(4, sign) + chest(-3, sign));
  });

  test("leaves out a joint with no weight, and has no room with none", () => {
    assert.equal(prepareHumanTrunkPoseTwistRoom(body, { lumbar: 0, thoracic: 1, cervical: 0 })(posture, 1), chest(-3, 1));
    assert.equal(prepareHumanTrunkPoseTwistRoom(body, { lumbar: 0, thoracic: 0, cervical: 1 })(posture, 1), 0);
  });
});
