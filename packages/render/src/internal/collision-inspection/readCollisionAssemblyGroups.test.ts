import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { ASSEMBLY } from "./ASSEMBLY";
import { bindCollisionAssembly } from "./bindCollisionAssembly";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";

interface IFixture {
  root: THREE.Group;
  parts: [THREE.Mesh, THREE.Mesh, THREE.Mesh];
}

function built(): IFixture {
  const root: THREE.Group = new THREE.Group();
  const part = (x: number): THREE.Mesh => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    mesh.position.set(x, 0, 0);
    root.add(mesh);
    return mesh;
  };
  const parts: [THREE.Mesh, THREE.Mesh, THREE.Mesh] = [part(0), part(1), part(2)];
  bindCollisionAssembly(root, parts);
  return { root, parts };
}

function groups(root: THREE.Object3D): THREE.Object3D[][] | undefined {
  root.updateWorldMatrix(true, true);
  return readCollisionAssemblyGroups(root)?.map((group: ReadonlySet<THREE.Object3D>): THREE.Object3D[] => [...group]);
}

describe("readCollisionAssemblyGroups", (): void => {
  test("reads one group while the parts have not moved, or have moved only with the root", (): void => {
    const { root, parts } = built();
    assert.deepEqual(groups(root), [parts]);
    root.position.set(3, 1, -2);
    root.rotation.set(0.3, 1.1, 0);
    assert.deepEqual(groups(root), [parts]);
  });

  test("splits the parts by the rigid motion each made since build, in original order", (): void => {
    const { root, parts } = built();
    parts[1].position.y += 0.5;
    assert.deepEqual(groups(root), [[parts[0], parts[2]], [parts[1]]]);
  });

  test("keeps parts together within a relative 2^-20 of each motion element", (): void => {
    const { root, parts } = built();
    parts[2].position.x += (1 / 4194304);
    assert.deepEqual(groups(root), [parts]);
    parts[2].position.x += (1 / 262144);
    assert.equal(groups(root)?.length, 2);
  });

  test("reads nothing for an unbuilt root or once a recorded part is gone", (): void => {
    assert.equal(groups(new THREE.Group()), undefined);
    const { root, parts } = built();
    parts[1].removeFromParent();
    assert.equal(groups(root), undefined);
  });

  test("reads nothing once a part has left the root with its ancestor", (): void => {
    const { root, parts } = built();
    const arm: THREE.Group = new THREE.Group();
    root.add(arm);
    arm.add(parts[0]);
    assert.deepEqual(groups(root), [parts]);
    new THREE.Group().add(arm);
    assert.equal(groups(root), undefined);
  });

  test("reads a restored record by uuid when the binding does not match it", (): void => {
    const { root, parts } = built();
    root.userData[ASSEMBLY] = JSON.parse(JSON.stringify(root.userData[ASSEMBLY]));
    parts[0].position.z = 1;
    assert.deepEqual(groups(root), [[parts[0]], [parts[1], parts[2]]]);
  });
});
