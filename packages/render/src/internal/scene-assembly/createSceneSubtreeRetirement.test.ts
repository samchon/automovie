import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSceneSubtreeRetirement } from "./createSceneSubtreeRetirement";

/** The number of dispose events a geometry or material emits, counted by listener. */
function countDisposals(target: THREE.BufferGeometry | THREE.Material | THREE.Texture): { count: number } {
  const counter: { count: number } = { count: 0 };
  target.addEventListener("dispose", (): void => {
    ++counter.count;
  });
  return counter;
}

describe("createSceneSubtreeRetirement", (): void => {
  test("disposes the geometry and material of the subtree once, however often it is asked", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    const geometries: { count: number } = countDisposals(geometry);
    const materials: { count: number } = countDisposals(material);
    const retire: () => void = createSceneSubtreeRetirement(group);
    assert.equal(geometries.count, 0);
    retire();
    retire();
    assert.deepEqual([geometries.count, materials.count], [1, 1]);
  });

  test("retires what the subtree held when it was snapshotted, not what it holds later", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const substitute: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    const group: THREE.Group = new THREE.Group();
    group.add(mesh);
    const original: { count: number } = countDisposals(material);
    const later: { count: number } = countDisposals(substitute);
    const retire: () => void = createSceneSubtreeRetirement(group);
    mesh.material = substitute;
    retire();
    assert.deepEqual([original.count, later.count], [1, 0]);
  });

  test("leaves the textures of the materials with their owners", (): void => {
    const map: THREE.Texture = new THREE.Texture();
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ map })));
    const textures: { count: number } = countDisposals(map);
    createSceneSubtreeRetirement(group)();
    assert.equal(textures.count, 0);
  });

  test("attempts every resource when one fails and rethrows the same failure on later calls", (): void => {
    const first: THREE.BufferGeometry = new THREE.BoxGeometry();
    const second: THREE.BufferGeometry = new THREE.SphereGeometry();
    const failure: Error = new Error("driver refused");
    first.addEventListener("dispose", (): void => {
      throw failure;
    });
    const reached: { count: number } = countDisposals(second);
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(first, new THREE.MeshBasicMaterial()), new THREE.Mesh(second, new THREE.MeshBasicMaterial()));
    const retire: () => void = createSceneSubtreeRetirement(group);
    for (let call: number = 0; call < 2; ++call)
      assert.throws(
        () => retire(),
        (error: unknown): boolean => error === failure,
      );
    assert.equal(reached.count, 1);
  });
});
