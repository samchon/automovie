import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { computeSkinPoseEnvelope } from "./computeSkinPoseEnvelope";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";

interface IRigged {
  readonly pose: ISkinPose;
  readonly position: THREE.BufferAttribute;
}

function rigged(method: "linear" | "dual-quaternion", offsets: number[], turn: number = 0): IRigged {
  const bones: THREE.Bone[] = offsets.map((x: number): THREE.Bone => {
    const bone: THREE.Bone = new THREE.Bone();
    bone.position.set(x, 0, 0);
    bone.updateMatrixWorld(true);
    return bone;
  });
  for (const last of bones.slice(-1)) {
    last.rotation.z = turn;
    last.updateMatrixWorld(true);
  }
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const position: THREE.BufferAttribute = new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3);
  geometry.setAttribute("position", position);
  const pose: ISkinPose = createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton(bones, bones.map((): THREE.Matrix4 => new THREE.Matrix4())),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  });
  refreshSkinPosePalette(pose, Int32Array.from(offsets.keys()));
  return { pose, position };
}

describe("computeSkinPoseEnvelope", (): void => {
  test("anchors on the image in the middle of a row of joints", (): void => {
    const offsets: number[] = Array.from({ length: 64 }, (_, i: number): number => i);
    const { pose, position }: IRigged = rigged("dual-quaternion", offsets);
    assert.ok(computeSkinPoseEnvelope(pose, Int32Array.from(offsets.keys()), position, 0));
    // The two middle images tie. Each is 32 m from its farther endpoint.
    assert.ok(Math.abs(pose.envelope.center.x - 31) < 1e-12);
    assert.ok(Math.abs(pose.envelope.radius - (33 + 64 * SKIN_GPU_RELATIVE_ERROR)) < 1e-12);
  });

  test("bounds the blend of several rotations by the two that lie farthest apart", (): void => {
    const { pose, position }: IRigged = rigged("dual-quaternion", [0, 1, 2, 3, 4]);
    const used: Int32Array = Int32Array.of(0, 1, 2, 3, 4);
    // The turn of the fourth joint and the greatest angle between two of the five.
    for (const [turn, widest] of [[0.2, 0.6], [1, 1.4], [2.8, 3.2], [-0.7, 0.7]] as const) {
      for (const [i, angle] of [0, -0.4, -0.4, turn, 0].entries()) {
        const bone: THREE.Bone = pose.mesh.skeleton.bones[i]!;
        bone.rotation.z = angle;
        bone.updateMatrixWorld(true);
      }
      refreshSkinPosePalette(pose, used);
      // Unit quaternions enclose half the angle of their turns.
      const alignment: number = AutoMovieGeometryMath.cos(widest / 2);
      assert.equal(computeSkinPoseEnvelope(pose, used, position, 0), true);
      const radius: number = 1 + 2 / Math.sqrt(alignment + (1 - alignment) / 5);
      assert.ok(Math.abs(pose.envelope.radius - radius - (2 + radius) * SKIN_GPU_RELATIVE_ERROR) < 1e-12);
    }
  });

  test("centres the sphere on the anchor image and grows the rest radius by the spread, then pads it", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 2, 3]);
    assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1, 2), position, position.version), true);
    // The rest sphere is centred at the origin with radius 1; the images sit
    // at x = 0, 2 and 3, and x = 2 is nearest its farthest other image (2 m).
    assert.deepEqual([pose.rest.center.toArray(), pose.rest.radius], [[0, 0, 0], 1]);
    assert.deepEqual(pose.envelope.center.toArray(), [2, 0, 0]);
    assert.equal(pose.envelope.radius, 3 + (2 + 3) * SKIN_GPU_RELATIVE_ERROR);
    assert.deepEqual(pose.restPosition, { attribute: position, version: position.version });
  });

  test("anchors on the lowest slot when reaches tie", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 4]);
    computeSkinPoseEnvelope(pose, Int32Array.of(0, 1), position, 0);
    assert.deepEqual(pose.envelope.center.toArray(), [0, 0, 0]);
  });

  test("divides the spread by the least length of a blended rotation, which is zero a whole turn apart", (): void => {
    for (const turn of [Math.PI / 3, Math.PI * 0.9]) {
      const { pose, position }: IRigged = rigged("dual-quaternion", [0, 1], turn);
      assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1), position, 0), true);
      // The mean of two unit rotations is as long as the cosine of half the angle between them.
      const length: number = AutoMovieGeometryMath.cos(turn / 4);
      assert.ok(Math.abs(pose.envelope.radius - (1 + 1 / length) * (1 + SKIN_GPU_RELATIVE_ERROR)) < 1e-6);
    }
    const { pose, position }: IRigged = rigged("dual-quaternion", [0, 1]);
    pose.palette[SKIN_JOINT_STRIDE + 19] = -1;
    assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1), position, 0), true);
    assert.equal(pose.envelope.radius, Infinity);
  });

  test("refuses a skin without weighted joints", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0]);
    assert.equal(computeSkinPoseEnvelope(pose, new Int32Array(0), position, 0), false);
  });
});
