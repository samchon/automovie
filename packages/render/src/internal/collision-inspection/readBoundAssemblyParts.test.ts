import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { ASSEMBLY_BINDINGS } from "./ASSEMBLY_BINDINGS";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import { readBoundAssemblyParts } from "./readBoundAssemblyParts";

interface IFixture {
  root: THREE.Group;
  parts: THREE.Mesh[];
  record: IAssemblyPart[];
  members: IBoundAssemblyPart[];
}

function bound(): IFixture {
  const root: THREE.Group = new THREE.Group();
  const parts: THREE.Mesh[] = [new THREE.Mesh(), new THREE.Mesh()];
  root.add(parts[0]!);
  parts[0]!.add(parts[1]!);
  const record: IAssemblyPart[] = parts.map(
    (part: THREE.Mesh): IAssemblyPart => ({ uuid: part.uuid, built: new THREE.Matrix4().toArray() }),
  );
  const members: IBoundAssemblyPart[] = parts.map(
    (part: THREE.Mesh, index: number): IBoundAssemblyPart => ({
      entry: record[index]!,
      part,
      inverseBuilt: new THREE.Matrix4(),
    }),
  );
  ASSEMBLY_BINDINGS.set(root, { record, members });
  return { root, parts, record, members };
}

describe("readBoundAssemblyParts", (): void => {
  test("returns the bound members while each still names its recorded part under the root", (): void => {
    const { root, record, members } = bound();
    assert.equal(readBoundAssemblyParts(root, record), members);
  });

  test("reads nothing for an unbound root or a record other than the bound one", (): void => {
    const { root, record } = bound();
    assert.equal(readBoundAssemblyParts(new THREE.Group(), record), undefined);
    assert.equal(readBoundAssemblyParts(root, [...record]), undefined);
  });

  test("reads nothing once a member's uuid no longer matches its entry", (): void => {
    const { root, record, parts } = bound();
    parts[1]!.uuid = THREE.MathUtils.generateUUID();
    assert.equal(readBoundAssemblyParts(root, record), undefined);
  });

  test("reads nothing once a member leaves the root's subtree, directly or through an ancestor", (): void => {
    const detached: IFixture = bound();
    detached.parts[1]!.removeFromParent();
    assert.equal(readBoundAssemblyParts(detached.root, detached.record), undefined);
    const moved: IFixture = bound();
    new THREE.Group().add(moved.parts[0]!);
    assert.equal(readBoundAssemblyParts(moved.root, moved.record), undefined);
  });

  test("reads nothing when the binding's member count differs from the record", (): void => {
    const { root, record, members } = bound();
    ASSEMBLY_BINDINGS.set(root, { record, members: members.slice(0, 1) });
    assert.equal(readBoundAssemblyParts(root, record), undefined);
  });
});
