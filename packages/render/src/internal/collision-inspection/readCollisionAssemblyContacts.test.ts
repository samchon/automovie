import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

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

  /** Touching pairs of boxes, by their places in the given list. */
  function touching(
    boxes: readonly { size: readonly number[]; at: readonly number[] }[],
    scale: number,
    fit?: number,
    restore: boolean = false,
  ): string[] {
    const root: THREE.Group = new THREE.Group();
    const parts: THREE.Mesh[] = boxes.map(({ size, at }): THREE.Mesh => {
      const part: THREE.Mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size[0]! * scale, size[1]! * scale, size[2]! * scale),
      );
      part.position.set(at[0]! * scale, at[1]! * scale, at[2]! * scale);
      root.add(part);
      return part;
    });
    bindCollisionAssembly(root, parts, fit);
    if (restore)
      root.userData = JSON.parse(JSON.stringify(root.userData));
    const names: string[] = parts.map((part: THREE.Mesh): string => part.uuid);
    return [...readCollisionAssemblyContacts(root)!]
      .map((pair: string): string =>
        pair.split("|").map((id: string): number => names.indexOf(id)).sort().join("-"),
      )
      .sort();
  }

  test("judges an assembly alike at every size and joins a gap only by the stated fit", (): void => {
    // Boxes 0 and 1 share a face, 2 stands 0.5 mm off, and bar 3 lies across
    // the top of bar 4, where no corner of one is near the other.
    const boxes = [
      { size: [1, 1, 1], at: [0, 0, 0] },
      { size: [1, 1, 1], at: [1, 0, 0] },
      { size: [1, 1, 1], at: [2.0005, 0, 0] },
      { size: [3, 0.1, 0.1], at: [0, 3.1, 0] },
      { size: [0.1, 0.1, 3], at: [0, 3, 0] },
    ];
    for (const scale of [0.01, 1, 100]) {
      assert.deepEqual(touching(boxes, scale), ["0-1", "3-4"], `scale ${scale}`);
      assert.deepEqual(touching(boxes, scale, 0.001 * scale), ["0-1", "1-2", "3-4"], `fit at scale ${scale}`);
      assert.deepEqual(touching(boxes, scale, 0.001 * scale, true), ["0-1", "1-2", "3-4"], `restored at scale ${scale}`);
    }
    assert.throws((): string[] => touching(boxes, 1, -1), RangeError);
  });
});
