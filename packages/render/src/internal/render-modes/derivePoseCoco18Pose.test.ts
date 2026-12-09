import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

import { derivePoseCoco18Pose } from "./derivePoseCoco18Pose";

describe("derivePoseCoco18Pose", (): void => {
  function at(x: number, y: number, z: number): THREE.Vector3 {
    return new THREE.Vector3(x, y, z);
  }

  function rig(): Map<AutoMovieHumanoidBone, THREE.Vector3> {
    return new Map<AutoMovieHumanoidBone, THREE.Vector3>([
      ["hips", at(0, 1, 0)],
      ["spine", at(0, 1.2, 0)],
      ["neck", at(0, 1.5, 0)],
      ["head", at(0, 1.65, 0)],
      ["leftEye", at(-0.03, 1.7, 0.12)],
      ["rightEye", at(0.03, 1.7, 0.12)],
      ["leftShoulder", at(-0.15, 1.5, 0)],
      ["leftUpperArm", at(-0.2, 1.45, 0)],
      ["leftLowerArm", at(-0.25, 1.15, 0)],
      ["leftHand", at(-0.28, 0.85, 0)],
      ["rightUpperArm", at(0.2, 1.45, 0)],
      ["rightLowerArm", at(0.25, 1.15, 0)],
      ["rightHand", at(0.28, 0.85, 0)],
      ["leftUpperLeg", at(-0.1, 0.95, 0)],
      ["leftLowerLeg", at(-0.1, 0.5, 0)],
      ["leftFoot", at(-0.1, 0.08, 0)],
      ["rightUpperLeg", at(0.1, 0.95, 0)],
      ["rightLowerLeg", at(0.1, 0.5, 0)],
      ["rightFoot", at(0.1, 0.08, 0)],
      ["leftIndexProximal", at(-0.29, 0.8, 0.02)],
      ["leftIndexIntermediate", at(-0.3, 0.76, 0.03)],
      ["leftIndexDistal", at(-0.31, 0.73, 0.04)],
    ]);
  }

  test("places joints at bones, shoulders at the upper-arm heads", (): void => {
    const pose = derivePoseCoco18Pose(rig());
    // 2/5 shoulders, 3/6 elbows, 4/7 wrists.
    assert.deepEqual(pose.body[2], at(0.2, 1.45, 0));
    assert.deepEqual(pose.body[5], at(-0.2, 1.45, 0));
    assert.deepEqual(pose.body[3], at(0.25, 1.15, 0));
    assert.deepEqual(pose.body[6], at(-0.25, 1.15, 0));
    assert.deepEqual(pose.body[4], at(0.28, 0.85, 0));
    assert.deepEqual(pose.body[7], at(-0.28, 0.85, 0));
    // 8/11 hips, 9/12 knees, 10/13 ankles.
    assert.deepEqual(pose.body[8], at(0.1, 0.95, 0));
    assert.deepEqual(pose.body[11], at(-0.1, 0.95, 0));
    assert.deepEqual(pose.body[9], at(0.1, 0.5, 0));
    assert.deepEqual(pose.body[13], at(-0.1, 0.08, 0));
  });

  test("computes the neck as the shoulders' midpoint, never the neck bone", (): void => {
    const pose = derivePoseCoco18Pose(rig());
    assert.deepEqual(pose.body[1], at(0, 1.45, 0));
  });

  test("faces the way the eyes offset from the head joint", (): void => {
    const pose = derivePoseCoco18Pose(rig());
    const nose: THREE.Vector3 = pose.body[0]!;
    const leftEye: THREE.Vector3 = pose.body[15]!;
    const rightEye: THREE.Vector3 = pose.body[14]!;
    assert.deepEqual([leftEye, rightEye], [at(-0.03, 1.7, 0.12), at(0.03, 1.7, 0.12)]);
    // The eyes sit forward of the head, so the nose is further forward.
    assert.ok(nose.z > 0.12, `nose z ${nose.z}`);
    assert.ok(Math.abs(nose.x) < 1e-9 && Math.abs(nose.y - 1.7) < 1e-9);
    // Ears outside the eyes and a little behind.
    const leftEar: THREE.Vector3 = pose.body[17]!;
    const rightEar: THREE.Vector3 = pose.body[16]!;
    assert.ok(leftEar.x < -0.03 && rightEar.x > 0.03);
    assert.ok(leftEar.z < 0.12 && rightEar.z < 0.12);
  });

  test("extends a fingertip one distal segment past the distal bone", (): void => {
    const pose = derivePoseCoco18Pose(rig());
    const hand: readonly (THREE.Vector3 | null)[] = pose.leftHand!;
    assert.deepEqual(hand[0], at(-0.28, 0.85, 0));
    // Index finger chain: keypoints 5-8.
    assert.deepEqual(hand[5], at(-0.29, 0.8, 0.02));
    assert.deepEqual(hand[6], at(-0.3, 0.76, 0.03));
    assert.deepEqual(hand[7], at(-0.31, 0.73, 0.04));
    assert.deepEqual(hand[8], at(-0.32, 0.7, 0.05));
    // Fingers the rig omits produce no keypoints.
    assert.equal(hand[1], null);
    assert.equal(hand[4], null);
    assert.equal(hand[9], null);
  });

  test("omits joints and hands whose bones a rig lacks", (): void => {
    const pose = derivePoseCoco18Pose(
      new Map<AutoMovieHumanoidBone, THREE.Vector3>([
        ["hips", at(0, 1, 0)],
        ["leftUpperArm", at(-0.2, 1.45, 0)],
      ]),
    );
    assert.equal(pose.body[0], null);
    assert.equal(pose.body[1], null);
    assert.deepEqual(pose.body[5], at(-0.2, 1.45, 0));
    assert.equal(pose.body[2], null);
    assert.equal(pose.leftHand, null);
    assert.equal(pose.rightHand, null);
  });

  test("draws a face from the head when a rig has no eye bones", (): void => {
    const bones: Map<AutoMovieHumanoidBone, THREE.Vector3> = rig();
    bones.delete("leftEye");
    bones.delete("rightEye");
    const pose = derivePoseCoco18Pose(bones);
    assert.ok(pose.body[0] !== null);
    assert.ok(pose.body[15] !== null);
    assert.ok(pose.body[17] !== null);
  });
});
