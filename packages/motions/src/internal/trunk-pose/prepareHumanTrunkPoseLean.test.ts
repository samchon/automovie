import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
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
      shoulder: AutoMovieEngineVector3.add(hip.point, { x: 0.18, y: 0.45, z: 0 }),
      elbow: AutoMovieEngineVector3.add(hip.point, { x: 0.2, y: 0.17, z: 0 }),
      wrist: AutoMovieEngineVector3.add(hip.point, { x: 0.2, y: -0.08, z: 0 }),
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    const leant = lean(posture, 30, [arm]);
    const shoulder = AutoMovieEngineVector3.add(
      hip.point,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(hip.axis)(30),
        AutoMovieEngineVector3.subtract(arm.shoulder, hip.point),
      ),
    );
    const shift = AutoMovieEngineVector3.subtract(shoulder, arm.shoulder);
    const goal = leant.limbs.leftArm!;
    assert.ok(vclose(goal.point, AutoMovieEngineVector3.add(arm.wrist, shift), 1e-12));
    assert.ok(vclose(goal.bend!, AutoMovieEngineVector3.add(arm.elbow, shift), 1e-12));
    assert.equal(goal.rotation, arm.rotation);
    assert.equal(leant.limbs.rightArm, posture.limbs.rightArm);
  });
});
