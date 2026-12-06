import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareThighs } from "./prepareThighs";

describe("prepareThighs", () => {
  async function seated() {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.45, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftUpperLeg: [90, 5, 0], rightUpperLeg: [90, 5, 0], leftLowerLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0] },
      limbs: {},
    };
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(prepareResolveHumanPosture(body)(posture).pose);
    return { body, posture, bones };
  }

  test("rests a hand on its thigh for each listed side and writes no other limb", async () => {
    const { body, posture, bones } = await seated();
    assert.deepEqual(Object.keys(prepareThighs(body, [])(posture, bones)), []);
    assert.deepEqual(Object.keys(prepareThighs(body, ["left"])(posture, bones)), ["leftArm"]);
    assert.deepEqual(Object.keys(prepareThighs(body, ["right"])(posture, bones)), ["rightArm"]);
    assert.deepEqual(Object.keys(prepareThighs(body, ["left", "right"])(posture, bones)).sort(), ["leftArm", "rightArm"]);
  });

  test("places each side's hand as its own reader does alone, a missing slide resting it unslid", async () => {
    const { body, posture, bones } = await seated();
    const both = prepareThighs(body, ["left", "right"])(posture, bones);
    assert.deepEqual(both.leftArm, prepareThighs(body, ["left"])(posture, bones).leftArm);
    assert.deepEqual(both.rightArm, prepareThighs(body, ["right"])(posture, bones, { left: 0.3, right: 0 }).rightArm);
  });
});
