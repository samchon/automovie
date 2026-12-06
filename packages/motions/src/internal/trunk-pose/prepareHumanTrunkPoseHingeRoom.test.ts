import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "./HUMAN_TRUNK_POSE_HIP_FLEXION";
import { prepareHumanTrunkPoseHingeRoom } from "./prepareHumanTrunkPoseHingeRoom";
import { prepareHumanTrunkPosePelvisRoom } from "./prepareHumanTrunkPosePelvisRoom";

describe("prepareHumanTrunkPoseHingeRoom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const free: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  // Feet planted under the hips, a hip width apart.
  const planted = (pitch: number): IAutoMovieMotionHumanPosture => ({
    ...free,
    pitch,
    limbs: {
      leftLeg: { point: { x: 0.1, y: 0.08, z: 0 }, bend: { x: 0.1, y: 0.5, z: 0.3 } },
      rightLeg: { point: { x: -0.1, y: 0.08, z: 0 }, bend: { x: -0.1, y: 0.5, z: 0.3 } },
    },
  });
  const room = prepareHumanTrunkPoseHingeRoom(body);
  const pelvis = prepareHumanTrunkPosePelvisRoom(body);

  test("leaves the whole hip flexion when either foot is unplaced", () => {
    assert.equal(room(free), HUMAN_TRUNK_POSE_HIP_FLEXION);
  });

  test("is the pelvis's room beyond the pitch already taken, never negative", () => {
    for (const pitch of [0, 10, 40, 170]) {
      const posture: IAutoMovieMotionHumanPosture = planted(pitch);
      assert.equal(room(posture), Math.max(0, pelvis(posture) - pitch), String(pitch));
    }
  });
});
