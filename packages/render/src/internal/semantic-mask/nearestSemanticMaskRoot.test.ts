import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearestSemanticMaskRoot } from "./nearestSemanticMaskRoot";

function entry(id: string): IAutoMovieSemanticMaskEntry {
  return { id, kind: "node", label: null, color: "#ff0000", owner: null, nodes: [id], slot: null };
}

describe("nearestSemanticMaskRoot", (): void => {
  test("resolves an object to the entry of its closest registered ancestor or itself", (): void => {
    const outer: THREE.Object3D = new THREE.Object3D();
    const inner: THREE.Object3D = new THREE.Object3D();
    const leaf: THREE.Object3D = new THREE.Object3D();
    outer.add(inner);
    inner.add(leaf);
    const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = new Map([
      [outer, entry("outer")],
      [inner, entry("inner")],
    ]);
    assert.equal(nearestSemanticMaskRoot(leaf, roots)?.id, "inner");
    assert.equal(nearestSemanticMaskRoot(inner, roots)?.id, "inner");
    assert.equal(nearestSemanticMaskRoot(outer, roots)?.id, "outer");
  });

  test("resolves nothing for an object outside every registered subtree", (): void => {
    const parent: THREE.Object3D = new THREE.Object3D();
    const child: THREE.Object3D = new THREE.Object3D();
    parent.add(child);
    assert.equal(nearestSemanticMaskRoot(child, new Map([[new THREE.Object3D(), entry("other")]])), undefined);
  });
});
