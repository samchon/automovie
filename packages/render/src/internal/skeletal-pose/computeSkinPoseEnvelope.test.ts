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
  test("reads equal rotation runs in linear work and stops at the first rejected pair", (): void => {
    const offsets: number[] = Array.from({ length: 64 }, (_, i: number): number => i);
    const { pose, position }: IRigged = rigged("dual-quaternion", offsets);
    const used: Int32Array = Int32Array.from(offsets.keys());
    const table: Float64Array = pose.palette;
    let reads: number = 0;
    pose.palette = new Proxy(table, {
      get(target: Float64Array, key: string | symbol): unknown {
        if (typeof key === "string" && Number(key) % SKIN_JOINT_STRIDE >= 16) ++reads;
        return Reflect.get(target, key);
      },
    });
    // Opposite representatives encode the same rotation and translation.
    for (let j: number = 1; j < used.length; j += 2)
      for (let k: number = 16; k < 24; ++k) {
        const at: number = j * SKIN_JOINT_STRIDE + k;
        table[at] = -table[at]!;
      }
    assert.ok(computeSkinPoseEnvelope(pose, used, position, 0));
    assert.ok(reads <= 8 * used.length);
    // The two middle images tie. Each is 32 m from its farther endpoint.
    assert.ok(Math.abs(pose.envelope.center.x - 31) < 1e-12);
    assert.ok(Math.abs(pose.envelope.radius - (33 + 64 * SKIN_GPU_RELATIVE_ERROR)) < 1e-12);
    table[SKIN_JOINT_STRIDE + 19] = 0;
    table[SKIN_JOINT_STRIDE + 18] = 1;
    reads = 0;
    assert.equal(computeSkinPoseEnvelope(pose, used, position, 0), false);
    assert.ok(reads <= 16);
  });

  test("matches the exhaustive quaternion minimum across repeated and distinct rotations", (): void => {
    const { pose, position }: IRigged = rigged("dual-quaternion", [0, 1, 2, 3, 4]);
    const used: Int32Array = Int32Array.of(0, 1, 2, 3, 4);
    for (const turn of [0.2, 1, 2.8, -0.7]) {
      const rotations: THREE.Quaternion[] = [];
      for (const [i, angle] of [0, -0.4, -0.4, turn, 0].entries()) {
        const bone: THREE.Bone = pose.mesh.skeleton.bones[i]!;
        bone.rotation.z = angle;
        bone.updateMatrixWorld(true);
        rotations.push(bone.quaternion);
      }
      refreshSkinPosePalette(pose, used);
      let alignment: number = 1;
      for (const q of rotations)
        for (const r of rotations) alignment = Math.min(alignment, Math.abs(q.dot(r)));
      assert.equal(computeSkinPoseEnvelope(pose, used, position, 0), alignment > 0.25);
      if (alignment > 0.25) {
        const radius: number = 1 + 2 / alignment;
        assert.ok(Math.abs(pose.envelope.radius - radius - (2 + radius) * SKIN_GPU_RELATIVE_ERROR) < 1e-12);
      }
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

  test("divides the spread by the least dual alignment and refuses one at or below a quarter", (): void => {
    const { pose: loose, position }: IRigged = rigged("dual-quaternion", [0, 1], Math.PI * 0.9);
    assert.equal(computeSkinPoseEnvelope(loose, Int32Array.of(0, 1), position, 0), false);
    const turn: number = Math.PI / 3;
    const { pose: near }: IRigged = rigged("dual-quaternion", [0, 1], turn);
    assert.equal(computeSkinPoseEnvelope(near, Int32Array.of(0, 1), position, 0), true);
    const least: number = Math.cos(turn / 2);
    assert.ok(Math.abs(near.envelope.radius - (1 + 1 / least) * (1 + SKIN_GPU_RELATIVE_ERROR)) < 1e-6);
  });

  test("refuses a skin without weighted joints", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0]);
    assert.equal(computeSkinPoseEnvelope(pose, new Int32Array(0), position, 0), false);
  });
});
