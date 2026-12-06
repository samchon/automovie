import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import { bindCollisionAssembly } from "./bindCollisionAssembly";
import { readCollisionAssemblyContacts } from "./readCollisionAssemblyContacts";

function built(): THREE.Group {
  const root: THREE.Group = new THREE.Group();
  const parts: THREE.Mesh[] = [0, 1, 5].map((x: number): THREE.Mesh => {
    const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    part.position.set(x, 0, 0);
    root.add(part);
    return part;
  });
  bindCollisionAssembly(root, parts);
  return root;
}

describe("readCollisionAssemblyContacts", (): void => {
  test("returns the contacts kept on the bound record without recomputing them", (): void => {
    const root: THREE.Group = built();
    assert.equal(readCollisionAssemblyContacts(root), Reflect.get(root.userData[ASSEMBLY], ASSEMBLY_CONTACTS));
  });

  test("rebuilds the same contacts for a restored record that lost them", (): void => {
    const root: THREE.Group = built();
    const kept: ReadonlySet<string> | undefined = readCollisionAssemblyContacts(root);
    root.userData[ASSEMBLY] = JSON.parse(JSON.stringify(root.userData[ASSEMBLY]));
    const rebuilt: ReadonlySet<string> | undefined = readCollisionAssemblyContacts(root);
    assert.notEqual(rebuilt, kept);
    assert.deepEqual(rebuilt, kept);
  });

  test("reads nothing for an unbuilt root or a restored record missing a part", (): void => {
    assert.equal(readCollisionAssemblyContacts(new THREE.Group()), undefined);
    const root: THREE.Group = built();
    root.userData[ASSEMBLY] = JSON.parse(JSON.stringify(root.userData[ASSEMBLY]));
    const [first] = root.children;
    assert.ok(first !== undefined);
    first.removeFromParent();
    assert.equal(readCollisionAssemblyContacts(root), undefined);
  });
});
