import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { resolvedBones } from "../../../internal/test/motions/resolvedBones";

describe("AutoMovieMotionHumanPosture", () => {
  test("prepareColliderPlacement places profile segments in order and omits absent bones", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)({
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }),
    );
    const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
    const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
    assert.equal(placed.length, body.colliders.segments.length);
    for (const [index, segment] of body.colliders.segments.entries()) {
      const shown = placed[index]!;
      const bone = bones[AutoMovieGeometryBoneIndex[segment.bone as keyof typeof AutoMovieGeometryBoneIndex]]!;
      const expected = AutoMovieGeometryVector3.add(
        bone.worldPosition,
        AutoMovieGeometryQuaternion.rotateVector(bone.worldRotation, segment.offset),
      );
      assert.ok(AutoMovieGeometryVector3.distance(shown.pose.position, expected) < 1e-12, segment.bone);
      assert.equal(shown.shapes, segment.shapes);
    }
    const onlyChest = place(resolvedBones([["chest", { x: 0, y: 1, z: 0 }]]));
    assert.ok(onlyChest.length > 0);
    assert.ok(onlyChest.every(({ bone }) => bone === "chest"));
  });

  test("prepareColliderDistance gives signed point and segment distances that repeat on the same bones", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)({
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }),
    );
    const read = AutoMovieMotionHumanPosture.prepareColliderDistance(body)(bones);
    const chest = bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition;
    const inside: IAutoMovieMotionHumanColliders.IDistance = read(chest, chest);
    assert.ok(Number.isFinite(inside.distance));
    assert.ok(inside.distance <= 0, `${inside.distance}`);
    const far = read({ x: 4, y: 1, z: 0 }, { x: 4, y: 1, z: 0 });
    assert.ok(far.distance > 1);
    const segment = read({ x: 4, y: 0, z: 0 }, { x: 4, y: 2, z: 0 });
    assert.ok(Number.isFinite(segment.distance) && segment.distance <= far.distance);
    const again = read(chest, chest);
    assert.ok(Math.abs(again.distance - inside.distance) < 1e-12);
    assert.equal(again.bone, inside.bone);
  });
});
