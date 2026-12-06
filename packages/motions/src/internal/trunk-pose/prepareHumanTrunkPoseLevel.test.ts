import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseLevel } from "./prepareHumanTrunkPoseLevel";

describe("prepareHumanTrunkPoseLevel", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: body.measure.hipHeight, z: 2 },
    yaw: 90,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const level = prepareHumanTrunkPoseLevel(body);
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;

  test("is the root itself for an upright posture", () => {
    assert.ok(vclose(level(standing), standing.root, 1e-12));
  });

  test("shifts the root by where a pitch about the hip joint carries the rest hips", () => {
    // The hip joint stays where a level pelvis puts it: root + R(yaw, pitch) h - R(yaw) h.
    const yawed = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const pitched = AutoMovieEngineQuaternion.multiply(
      yawed,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      standing.root,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineQuaternion.rotateVector(pitched, hips),
        AutoMovieEngineQuaternion.rotateVector(yawed, hips),
      ),
    );
    assert.ok(vclose(level({ ...standing, pitch: 30 }), expected, 1e-9));
  });
});
