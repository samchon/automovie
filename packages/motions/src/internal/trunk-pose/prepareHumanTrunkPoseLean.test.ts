import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanTrunkPoseAbout } from "./prepareHumanTrunkPoseAbout";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseLean } from "./prepareHumanTrunkPoseLean";

describe("prepareHumanTrunkPoseLean", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const hip = prepareHumanTrunkPoseAxis(body)(posture);
  const lean = prepareHumanTrunkPoseLean(body);

  test("hinges the whole posture about the hip point by the pitch", () => {
    assert.deepEqual(lean(posture, 25), prepareHumanTrunkPoseAbout()(posture, hip.point, { pitch: 25, roll: 0 }));
  });

  test("hangs a free arm plumb from the carried shoulder: moved by the shoulder's displacement, its attitude kept", () => {
    const arm = {
      side: "left" as const,
      shoulder: AutoMovieCoreVector3.add(hip.point, { x: 0.18, y: 0.45, z: 0 }),
      elbow: AutoMovieCoreVector3.add(hip.point, { x: 0.2, y: 0.17, z: 0 }),
      wrist: AutoMovieCoreVector3.add(hip.point, { x: 0.2, y: -0.08, z: 0 }),
      rotation: AutoMovieCoreQuaternion.identity(),
    };
    const leant = lean(posture, 30, [arm]);
    const shoulder = AutoMovieCoreVector3.add(
      hip.point,
      AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.prepareAxisAngle(hip.axis)(30),
        AutoMovieCoreVector3.subtract(arm.shoulder, hip.point),
      ),
    );
    const shift = AutoMovieCoreVector3.subtract(shoulder, arm.shoulder);
    const goal = leant.limbs.leftArm!;
    assert.ok(vclose(goal.point, AutoMovieCoreVector3.add(arm.wrist, shift), 1e-12));
    assert.ok(vclose(goal.bend!, AutoMovieCoreVector3.add(arm.elbow, shift), 1e-12));
    assert.equal(goal.rotation, arm.rotation);
    assert.equal(leant.limbs.rightArm, posture.limbs.rightArm);
  });
});
