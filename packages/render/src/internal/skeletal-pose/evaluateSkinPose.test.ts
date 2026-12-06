import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";

interface IRigged {
  pose: ISkinPose;
  /** The second bone, 1 m above the root, that skins the second vertex. */
  tip: THREE.Bone;
}

/** Two vertices, each fully weighted to its own bone; bone 1 starts 1 m up. */
function rigged(method: ISkinPoseMesh["method"] = "linear"): IRigged {
  const root: THREE.Bone = new THREE.Bone();
  const tip: THREE.Bone = new THREE.Bone();
  tip.position.set(0, 1, 0);
  root.updateMatrixWorld(true);
  tip.updateMatrixWorld(true);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  const pose: ISkinPose = createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton([root, tip], [new THREE.Matrix4(), new THREE.Matrix4()]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  });
  return { pose, tip };
}

describe("evaluateSkinPose", (): void => {
  test("poses each vertex by its joints and caches the extent, radius and float32 padding", (): void => {
    const methods: ISkinPoseMesh["method"][] = ["linear", "dual-quaternion"];
    for (const method of methods) {
      const { pose } = rigged(method);
      evaluateSkinPose(pose);
      assert.deepEqual([...pose.posed], [1, 0, 0, -1, 1, 0], method);
      assert.deepEqual([pose.extent.min.toArray(), pose.extent.max.toArray()], [[-1, 0, 0], [1, 1, 0]]);
      assert.equal(pose.radius, Math.hypot(1, 0.5));
      assert.equal(pose.padding, 1 * SKIN_GPU_RELATIVE_ERROR);
    }
  });

  test("keeps the cache under the same key and follows a moved bone once the table is checked", (): void => {
    const { pose, tip } = rigged();
    evaluateSkinPose(pose);
    const posed: Float32Array = pose.posed;
    tip.position.y = 3;
    tip.updateMatrixWorld(true);
    evaluateSkinPose(pose);
    assert.equal(pose.posed[4], 1);
    evaluateSkinPose(pose, true);
    assert.equal(pose.posed, posed);
    assert.equal(pose.posed[4], 3);
  });

  test("morphs through three's own query while an influence is live", (): void => {
    const { pose } = rigged();
    // A relative target lifts the first vertex 2 m in z; half its influence lifts it 1 m.
    const influences: number[] = [0.5];
    pose.mesh.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 0], 3)];
    pose.mesh.geometry.morphTargetsRelative = true;
    pose.mesh.morphTargetInfluences = influences;
    evaluateSkinPose(pose);
    assert.deepEqual([...pose.posed], [1, 0, 1, -1, 1, 0]);
    assert.equal(pose.poseMorphs.length, 1);
    influences[0] = 0;
    evaluateSkinPose(pose);
    assert.deepEqual([...pose.posed], [1, 0, 0, -1, 1, 0]);
    assert.equal(pose.poseMorphs.length, 0);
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
