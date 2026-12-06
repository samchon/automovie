import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assemblyPartsByUuid } from "./assemblyPartsByUuid";

describe("assemblyPartsByUuid", (): void => {
  test("indexes the root and every descendant by uuid", (): void => {
    const root: THREE.Group = new THREE.Group();
    const arm: THREE.Object3D = new THREE.Object3D();
    const hand: THREE.Mesh = new THREE.Mesh();
    root.add(arm);
    arm.add(hand);
    const parts: ReadonlyMap<string, THREE.Object3D> = assemblyPartsByUuid(root);
    assert.equal(parts.size, 3);
    for (const object of [root, arm, hand]) assert.equal(parts.get(object.uuid), object);
  });

  test("finds none of the originals in a clone, whose parts carry new uuids", (): void => {
    const root: THREE.Group = new THREE.Group();
    const part: THREE.Mesh = new THREE.Mesh();
    root.add(part);
    const clone: ReadonlyMap<string, THREE.Object3D> = assemblyPartsByUuid(root.clone());
    assert.equal(clone.size, 2);
    assert.equal(clone.has(root.uuid), false);
    assert.equal(clone.has(part.uuid), false);
  });
});
