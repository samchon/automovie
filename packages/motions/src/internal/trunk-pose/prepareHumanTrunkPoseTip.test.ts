import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanTrunkPoseTip } from "./prepareHumanTrunkPoseTip";

describe("prepareHumanTrunkPoseTip", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Stands at (1, 0.9, 2) facing 90 degrees, so the heading's forward is +X.
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0.9, z: 2 },
    yaw: 90,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  /** The hip joint, root + R h with h the rest hips. */
  const hip = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), body.rest[AutoMovieEngineBoneIndex.hips]!),
    );
  const tip = prepareHumanTrunkPoseTip(body);

  test("pitches the trunk about the hip joint, which stays put", () => {
    const tipped: IAutoMovieMotionHumanPosture = tip(standing, 30, 0);
    assert.equal(tipped.pitch, 30);
    assert.ok(vclose(hip(tipped), hip(standing), 1e-12));
  });

  test("moves the hip joint back along the heading by the setback", () => {
    assert.ok(
      vclose(hip(tip(standing, 30, 0.05)), AutoMovieEngineVector3.add(hip(standing), { x: -0.05, y: 0, z: 0 }), 1e-12),
    );
  });
});
