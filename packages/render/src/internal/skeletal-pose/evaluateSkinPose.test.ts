import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";

/** Two vertices, each fully weighted to its own bone; bone 1 starts 1 m up. */
function rigged(method: "linear" | "dual-quaternion" = "linear"): { pose: ISkinPose; bones: THREE.Bone[] } {
  const bones: THREE.Bone[] = [new THREE.Bone(), new THREE.Bone()];
  bones[1]!.position.set(0, 1, 0);
  for (const bone of bones) bone.updateMatrixWorld(true);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  const pose: ISkinPose = createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  });
  return { pose, bones };
}

describe("evaluateSkinPose", (): void => {
  test("poses each vertex by its joints and caches the extent, radius and float32 padding", (): void => {
    for (const method of ["linear", "dual-quaternion"] as const) {
      const { pose } = rigged(method);
      evaluateSkinPose(pose);
      assert.deepEqual([...pose.posed], [1, 0, 0, -1, 1, 0], method);
      assert.deepEqual([pose.extent.min.toArray(), pose.extent.max.toArray()], [[-1, 0, 0], [1, 1, 0]]);
      assert.equal(pose.radius, Math.hypot(1, 0.5));
      assert.equal(pose.padding, 1 * SKIN_GPU_RELATIVE_ERROR);
    }
  });

  test("keeps the cache under the same key and follows a moved bone once the table is checked", (): void => {
    const { pose, bones } = rigged();
    evaluateSkinPose(pose);
    const posed: Float32Array = pose.posed;
    bones[1]!.position.y = 3;
    bones[1]!.updateMatrixWorld(true);
    evaluateSkinPose(pose);
    assert.equal(pose.posed[4], 1);
    evaluateSkinPose(pose, true);
    assert.equal(pose.posed, posed);
    assert.equal(pose.posed[4], 3);
  });

  test("morphs through three's own query while an influence is live", (): void => {
    const { pose } = rigged();
    pose.mesh.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 0], 3)];
    pose.mesh.geometry.morphTargetsRelative = true;
    pose.mesh.morphTargetInfluences = [0.5];
    const morphed: THREE.Mesh = new THREE.Mesh(pose.mesh.geometry);
    morphed.morphTargetInfluences = pose.mesh.morphTargetInfluences;
    const host: ISkinPose = createSkinPose(Object.assign(morphed, { skeleton: pose.mesh.skeleton, bindMatrix: new THREE.Matrix4(), bindMatrixInverse: new THREE.Matrix4(), method: "linear" as const }));
    evaluateSkinPose(host);
    assert.deepEqual([...host.posed], [1, 0, 1, -1, 1, 0]);
    assert.equal(host.poseMorphs.length, 1);
    host.mesh.morphTargetInfluences![0] = 0;
    evaluateSkinPose(host);
    assert.deepEqual([...host.posed], [1, 0, 0, -1, 1, 0]);
    assert.equal(host.poseMorphs.length, 0);
  });

  test("leaves an empty mesh with an empty extent and no padding", (): void => {
    const { pose } = rigged();
    for (const name of ["position", "skinIndex", "skinWeight"])
      pose.mesh.geometry.setAttribute(name, new THREE.Float32BufferAttribute([], name === "position" ? 3 : 4));
    evaluateSkinPose(pose);
    assert.ok(pose.extent.isEmpty());
    assert.deepEqual([pose.posed.length, pose.radius, pose.padding], [0, 0, 0]);
  });
});
