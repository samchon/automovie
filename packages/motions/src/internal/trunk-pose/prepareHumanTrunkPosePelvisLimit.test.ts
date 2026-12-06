import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "./HUMAN_TRUNK_POSE_HIP_FLEXION";
import { prepareHumanTrunkPosePelvisLimit } from "./prepareHumanTrunkPosePelvisLimit";

describe("prepareHumanTrunkPosePelvisLimit", async () => {
  const body = await humanFixtureBody("m-average");
  const limit = prepareHumanTrunkPosePelvisLimit(body);
  const { thigh, shank } = body.measure;
  const root = { x: 0, y: body.measure.hipHeight, z: 0 };
  const leftHip = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const rightHip = body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  const ankles = (ahead: number, drop: number): Record<"left" | "right", IAutoMovieVector3> => ({
    left: { x: leftHip.x, y: root.y + leftHip.y - drop, z: leftHip.z + ahead },
    right: { x: rightHip.x, y: root.y + rightHip.y - drop, z: rightHip.z + ahead },
  });

  test("leaves the whole hip flexion over straight legs with the ankles under the hip joints", () => {
    assert.equal(limit(root, 0, ankles(0, 10)), HUMAN_TRUNK_POSE_HIP_FLEXION);
  });

  test("spends the thigh's lean toward ankles ahead, at full reach exactly their angle", () => {
    const reach: number = thigh + shank;
    const lean: number = 30;
    const r: number = (lean * Math.PI) / 180;
    assert.ok(nclose(limit(root, 0, ankles(reach * Math.sin(r), reach * Math.cos(r))), HUMAN_TRUNK_POSE_HIP_FLEXION - lean, 1e-4));
  });

  test("adds the knee's opening to the thigh's flexion for ankles nearer than full reach", () => {
    const d: number = 0.8 * (thigh + shank);
    const opening: number = (Math.acos((thigh * thigh + d * d - shank * shank) / (2 * thigh * d)) * 180) / Math.PI;
    assert.ok(nclose(limit(root, 0, ankles(0, d)), Math.max(0, HUMAN_TRUNK_POSE_HIP_FLEXION - opening), 1e-9));
  });

  test("reads ahead along the heading, with the hip joints turned by it", () => {
    const reach: number = thigh + shank;
    const r: number = (30 * Math.PI) / 180;
    // At yaw 90 the body's +Z is world +X and its +X is world -Z.
    const turnedAnkle = (hip: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: hip.z + reach * Math.sin(r),
      y: root.y + hip.y - reach * Math.cos(r),
      z: -hip.x,
    });
    assert.ok(
      nclose(
        limit(root, 90, { left: turnedAnkle(leftHip), right: turnedAnkle(rightHip) }),
        HUMAN_TRUNK_POSE_HIP_FLEXION - 30,
        1e-4,
      ),
    );
  });
});
