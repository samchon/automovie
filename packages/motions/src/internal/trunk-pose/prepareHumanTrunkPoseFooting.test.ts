import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanTrunkPoseFooting } from "./prepareHumanTrunkPoseFooting";

describe("prepareHumanTrunkPoseFooting", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: body.measure.hipHeight, z: 2 },
    yaw: 40,
    pitch: 0,
    roll: 0,
    joints: { leftUpperLeg: [20, 0, 0], rightLowerLeg: [30, 0, 0] },
    limbs: {},
  };

  test("places each foot at its ankle with the foot bone's world rotation", () => {
    const feet = prepareHumanTrunkPoseFooting(body)(posture);
    const all = preparePoseBones(body)(prepareResolveHumanPosture(body)(posture).pose);
    for (const [side, bone] of [
      ["left", AutoMovieEngineBoneIndex.leftFoot],
      ["right", AutoMovieEngineBoneIndex.rightFoot],
    ] as const) {
      assert.ok(vclose(feet[side].ankle, all[bone]!.worldPosition, 1e-12), side);
      assert.ok(qclose(feet[side].rotation, all[bone]!.worldRotation, 1e-12), side);
    }
  });
});
