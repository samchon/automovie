import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanTrunkPoseSunk } from "./prepareHumanTrunkPoseSunk";

describe("prepareHumanTrunkPoseSunk", async () => {
  const body = await humanFixtureBody("m-average");
  const sunk = prepareHumanTrunkPoseSunk(body);
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const hipsOf = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(posture.root, AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), rest));

  test("returns a posture in place at no depth, back or inclination", () => {
    const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
    const same = sunk(standing, 0, 0, 0);
    assert.ok(vclose(same.root, standing.root, 1e-12));
    assert.ok(nclose(same.pitch, standing.pitch, 1e-12));
    assert.deepEqual(same.limbs, standing.limbs);
  });

  test("lowers the hips and moves them back along the yaw, wherever the trunk inclines", () => {
    const standing = prepareStandStance(body)({ x: 1, y: 0, z: 2 }, 90, {});
    for (const inclination of [0, 20, 45]) {
      const lowered = sunk(standing, 0.12, inclination, 0.05);
      // At yaw 90 the body's -Z (back) is world -X.
      assert.ok(vclose(hipsOf(lowered), AutoMovieEngineVector3.add(hipsOf(standing), { x: -0.05, y: -0.12, z: 0 }), 1e-9));
      assert.deepEqual(lowered.limbs, standing.limbs);
    }
  });

  test("pitches the pelvis forward with the inclination, never past what the planted legs leave", () => {
    const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
    const shallow = sunk(standing, 0.05, 10, 0);
    const deep = sunk(standing, 0.05, 40, 0);
    assert.ok(deep.pitch >= shallow.pitch);
    assert.ok(shallow.pitch >= standing.pitch);
  });
});
