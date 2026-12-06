import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindCollisionAssembly } from "./bindCollisionAssembly";
import { readCollisionAssembly } from "./readCollisionAssembly";

function built(): { root: THREE.Group; parts: [THREE.Mesh, THREE.Mesh] } {
  const root: THREE.Group = new THREE.Group();
  const parts: [THREE.Mesh, THREE.Mesh] = [new THREE.Mesh(new THREE.BoxGeometry()), new THREE.Mesh(new THREE.BoxGeometry())];
  parts[1].position.set(1, 0, 0);
  root.add(...parts);
  bindCollisionAssembly(root, parts);
  return { root, parts };
}

describe("readCollisionAssembly", (): void => {
  test("reads the whole assembly while every part still moves with the others", (): void => {
    const { root, parts } = built();
    root.position.set(0, 4, 0);
    root.updateWorldMatrix(true, true);
    assert.deepEqual(readCollisionAssembly(root), new Set(parts));
  });

  test("reads nothing once one part moves on its own, or for an unbuilt root", (): void => {
    const { root, parts } = built();
    parts[0].rotation.y = 0.2;
    root.updateWorldMatrix(true, true);
    assert.equal(readCollisionAssembly(root), undefined);
    assert.equal(readCollisionAssembly(new THREE.Group()), undefined);
  });
});
