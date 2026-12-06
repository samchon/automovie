import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";

describe("prepareHumanTrunkPoseAxis", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const left: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const right: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0.9, z: 2 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const read = prepareHumanTrunkPoseAxis(body);

  test("runs through the midpoint of the hip joints along the right-to-left unit axis", () => {
    const axis = read(posture);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(left, right), 0.5);
    assert.ok(vclose(axis.point, AutoMovieEngineVector3.add(posture.root, middle), 1e-12));
    assert.ok(vclose(axis.axis, AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.subtract(left, right)), 1e-12));
  });

  test("turns with the heading", () => {
    const axis = read({ ...posture, yaw: 90 });
    assert.ok(nclose(AutoMovieEngineVector3.length(axis.axis), 1, 1e-12));
    // Facing +X, the left is -Z.
    assert.ok(axis.axis.z < -0.99);
  });
});
