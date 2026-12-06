import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanTrunkPosePivot } from "./prepareHumanTrunkPosePivot";

describe("prepareHumanTrunkPosePivot", async () => {
  const body = await humanFixtureBody("m-average");
  const hips = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const hipsAt = (posture: IAutoMovieMotionHumanPosture) =>
    AutoMovieEngineVector3.add(posture.root, AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), hips));
  const posture: IAutoMovieMotionHumanPosture = { root: { x: 1, y: 0.1, z: 0 }, yaw: 40, pitch: 5, roll: 0, joints: {}, limbs: {} };

  test("adds the pitch and roll about the hip joint, which stays put", () => {
    const pivoted = prepareHumanTrunkPosePivot(body)(posture, { pitch: 20, roll: -6 });
    assert.equal(pivoted.pitch, 25);
    assert.equal(pivoted.roll, -6);
    assert.equal(pivoted.yaw, 40);
    assert.ok(vclose(hipsAt(pivoted), hipsAt(posture), 1e-12));
  });

  test("keeps the posture's root for no added tilt", () => {
    assert.ok(vclose(prepareHumanTrunkPosePivot(body)(posture, { pitch: 0, roll: 0 }).root, posture.root, 1e-12));
  });
});
