import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";

function bounded<T extends THREE.SkinnedMesh | THREE.InstancedMesh>(mesh: T): T {
  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1));
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  return mesh;
}

describe("invalidateSkinnedPose", (): void => {
  test("clears the bounds of every skin beneath the root, ours and three's", (): void => {
    const root: THREE.Group = new THREE.Group();
    const ours: PosedSkinnedMesh = bounded(new PosedSkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
    const foreign: THREE.SkinnedMesh = bounded(new THREE.SkinnedMesh());
    root.add(new THREE.Group().add(ours), foreign);
    invalidateSkinnedPose(root);
    for (const skin of [ours, foreign]) {
      assert.equal(skin.boundingBox, null);
      assert.equal(skin.boundingSphere, null);
    }
  });

  test("leaves the object bounds of an unskinned instanced mesh alone", (): void => {
    const root: THREE.Group = new THREE.Group();
    const rigid: THREE.InstancedMesh = bounded(new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1));
    root.add(rigid);
    invalidateSkinnedPose(root);
    assert.ok(rigid.boundingBox !== null && rigid.boundingSphere !== null);
  });
});
