import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { ASSEMBLY } from "./ASSEMBLY";
import { bindCollisionAssembly } from "./bindCollisionAssembly";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";

interface IFixture {
  root: THREE.Group;
  parts: THREE.Mesh[];
}

function built(): IFixture {
  const root: THREE.Group = new THREE.Group();
  const parts: THREE.Mesh[] = [0, 1, 2].map((x: number): THREE.Mesh => {
    const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    part.position.set(x, 0, 0);
    root.add(part);
    return part;
  });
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
    parts[1]!.position.y += 0.5;
    assert.deepEqual(groups(root), [[parts[0], parts[2]], [parts[1]]]);
  });

  test("keeps parts together within a relative 2^-20 of each motion element", (): void => {
    const { root, parts } = built();
    parts[2]!.position.x += 2 ** -22;
    assert.deepEqual(groups(root), [parts]);
    parts[2]!.position.x += 2 ** -18;
    assert.equal(groups(root)?.length, 2);
  });

  test("reads nothing for an unbuilt root or once a recorded part is gone", (): void => {
    assert.equal(groups(new THREE.Group()), undefined);
    const { root, parts } = built();
    parts[1]!.removeFromParent();
    assert.equal(groups(root), undefined);
  });

  test("reads a restored record by uuid when the binding does not match it", (): void => {
    const { root, parts } = built();
    root.userData[ASSEMBLY] = JSON.parse(JSON.stringify(root.userData[ASSEMBLY]));
    parts[0]!.position.z = 1;
    assert.deepEqual(groups(root), [[parts[0]], [parts[1], parts[2]]]);
  });
});
