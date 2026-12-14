import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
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
  const hips: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;

  test("is the root itself for an upright posture", () => {
    assert.ok(vclose(level(standing), standing.root, 1e-12));
  });

  test("shifts the root by where a pitch about the hip joint carries the rest hips", () => {
    // The hip joint stays where a level pelvis puts it: root + R(yaw, pitch) h - R(yaw) h.
    const yawed = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const pitched = AutoMovieCoreQuaternion.multiply(
      yawed,
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
    );
    const expected: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      standing.root,
      AutoMovieCoreVector3.subtract(
        AutoMovieCoreQuaternion.rotateVector(pitched, hips),
        AutoMovieCoreQuaternion.rotateVector(yawed, hips),
      ),
    );
    assert.ok(vclose(level({ ...standing, pitch: 30 }), expected, 1e-9));
  });
});
