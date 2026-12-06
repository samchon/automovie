import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "./HUMAN_TRUNK_POSE_HIP_FLEXION";
import { prepareHumanTrunkPosePelvisRoom } from "./prepareHumanTrunkPosePelvisRoom";

describe("prepareHumanTrunkPosePelvisRoom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Upright and facing +Z, so the level pelvis's hip joints sit at root + rest.
  const free: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const room = prepareHumanTrunkPosePelvisRoom(body);
  const leftHip: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const rightHip: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  /** Both ankles `ahead` metres in front of their hip joints and `drop` below them. */
  const feet = (ahead: number, drop: number): IAutoMovieMotionHumanPosture => ({
    ...free,
    limbs: {
      leftLeg: {
        point: { x: leftHip.x, y: free.root.y + leftHip.y - drop, z: leftHip.z + ahead },
        bend: { x: leftHip.x, y: free.root.y + leftHip.y - drop / 2, z: leftHip.z + ahead / 2 + 0.3 },
      },
      rightLeg: {
        point: { x: rightHip.x, y: free.root.y + rightHip.y - drop, z: rightHip.z + ahead },
        bend: { x: rightHip.x, y: free.root.y + rightHip.y - drop / 2, z: rightHip.z + ahead / 2 + 0.3 },
      },
    },
  });

  test("is unbounded when either foot is unplaced", () => {
    assert.equal(room(free), Infinity);
  });

  test("leaves the whole hip flexion over straight legs with the ankles under the hip joints", () => {
    // Past full reach the law of cosines opens no knee angle and the thigh is vertical.
    assert.equal(room(feet(0, 10)), HUMAN_TRUNK_POSE_HIP_FLEXION);
  });

  test("narrows as the ankles come ahead of the hips, the thighs already flexed", () => {
    const leg: number = body.measure.thigh + body.measure.shank;
    const ahead: number = leg * Math.sin(Math.PI / 6);
    // Straight legs 30 degrees ahead of vertical take 30 degrees of the flexion.
    const thirty: number = room(feet(ahead, leg * Math.cos(Math.PI / 6)));
    assert.ok(Math.abs(thirty - (HUMAN_TRUNK_POSE_HIP_FLEXION - 30)) < 1e-4, String(thirty));
    assert.ok(room(feet(-0.2, 10)) === HUMAN_TRUNK_POSE_HIP_FLEXION);
  });
});
