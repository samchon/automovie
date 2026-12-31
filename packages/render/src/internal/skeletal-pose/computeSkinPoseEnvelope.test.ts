import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { computeSkinPoseEnvelope } from "./computeSkinPoseEnvelope";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";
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

/**
 * Compare the radius with the sphere of an exact blend, grown by `steps` roundings of the shader.
 *
 * The steps are counted by hand from the roundings that `boundSkinRounding` states, for vertices
 * within 1 m of the origin, identity binds and joints read from matrices. One rounding is 2^-23,
 * and one part in 64 more covers the products of errors. The binary64 growth of the exact
 * sphere stays far below a hundredth of a step.
 */
function grown(pose: ISkinPose, exact: number, steps: number): void {
  const found: number = ((pose.envelope.radius - exact) * 8388608) / (65 / 64);
  assert.ok(Math.abs(found - steps) < 1e-2, `${found} steps for ${steps}`);
}

describe("computeSkinPoseEnvelope", (): void => {
  test("anchors on the image in the middle of a row of joints", (): void => {
    const offsets: number[] = Array.from({ length: 64 }, (_, i: number): number => i);
    const { pose, position }: IRigged = rigged("dual-quaternion", offsets);
    assert.ok(computeSkinPoseEnvelope(pose, Int32Array.from(offsets.keys()), position, 0));
    // The two middle images tie. Each is 32 m from its farther endpoint.
    assert.ok(Math.abs(pose.envelope.center.x - 31) < 1e-12);
    // The direction is off by 25 + 64 + 10 = 99 steps. Joints up to 63 m away give a dual part of 31.5 m,
    // off by 63 (42 + 64) / 2 + 31.5 * 99 = 6457.5. About the place at rest, 99 + 4.5 sqrt(3) +
    // 3 sqrt(2) + 63 more make 6631.54, so the shift is off by
    // 2 (99 * 32.5 + 6631.54 + 32.5 sqrt(3)) = 19810.66. Eleven sums take 11 * 66 sqrt(3) = 1257.47, the
    // rest place 1.5 sqrt(3), the scale and the way back (6.5 + 5.5 sqrt(3)) 64 = 1025.68 and the stored
    // sphere 64 / 2.
    grown(pose, 33, 22128.406);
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
      const q: number = 1 / Math.sqrt(alignment + (1 - alignment) / 5);
      // The direction is off by 30 q + 10 steps, and the joints lie up to 4 m apart. The counted
      // products and sums, gathered by the powers of q:
      grown(pose, 1 + 2 * q, 240 * q * q + 544.2436 * q + 144.8199);
    }
  });

  test("centres the sphere on the anchor image and grows the rest radius by the spread, then pads it", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 2, 3]);
    assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1, 2), position, position.version), true);
    // The rest sphere is centred at the origin with radius 1; the images sit
    // at x = 0, 2 and 3, and x = 2 is nearest its farthest other image (2 m).
    assert.deepEqual([pose.rest.center.toArray(), pose.rest.radius], [[0, 0, 0], 1]);
    assert.deepEqual(pose.envelope.center.toArray(), [2, 0, 0]);
    // Three matrices, the weight and two sums take 16.5 steps of sqrt(3) (sqrt(3) sqrt(3) + 3) m, and
    // the stored sphere 5 / 2.
    grown(pose, 3, 173.973);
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
      const q: number = 1 / AutoMovieGeometryMath.cos(turn / 4);
      // As above for two joints 1 m apart, whose direction is off by 27 q + 10 steps.
      grown(pose, 1 + q, 54 * q * q + 211.3109 * q + 143.8199);
    }
    const { pose, position }: IRigged = rigged("dual-quaternion", [0, 1]);
    pose.palette[SKIN_JOINT_STRIDE + 19] = -1;
    assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1), position, 0), true);
    assert.equal(pose.envelope.radius, Infinity);
  });

  test("grows the sphere with the distance of the joints from the origin of the world", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 2, 3]);
    const used: Int32Array = Int32Array.of(0, 1, 2);
    computeSkinPoseEnvelope(pose, used, position, 0);
    const near: number = pose.envelope.radius;
    // The mesh goes with its bones, so every joint stays in the frame of the mesh.
    for (const bone of pose.mesh.skeleton.bones) bone.position.x += 1024;
    for (const bone of pose.mesh.skeleton.bones) bone.updateMatrixWorld(true);
    pose.mesh.bindMatrixInverse.makeTranslation(-1024, 0, 0);
    refreshSkinPosePalette(pose, used);
    computeSkinPoseEnvelope(pose, used, position, 0);
    assert.deepEqual(pose.envelope.center.toArray(), [2, 0, 0]);
    // 1024 m more in the way of a joint, which takes all 16.5 steps and the way back, sqrt(3), and in
    // the shift of the way back, which meets neither the bind nor the joint.
    const added: number = 1024 * (16.5 * Math.sqrt(3) + 7.5) * (65 / 64);
    assert.ok(Math.abs((pose.envelope.radius - near) * 8388608 - added) < 1e-2);
  });

  test("refuses a skin without weighted joints", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0]);
    assert.equal(computeSkinPoseEnvelope(pose, new Int32Array(0), position, 0), false);
  });
});
