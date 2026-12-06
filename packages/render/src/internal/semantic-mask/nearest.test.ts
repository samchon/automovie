import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { nearest } from "./nearest";

function entry(id: string): IAutoMovieSemanticMaskEntry {
  return { id, kind: "node", label: null, color: "#ff0000", owner: null, nodes: [id], slot: null };
}

describe("nearest", (): void => {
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
    assert.equal(nearest(leaf, roots)?.id, "inner");
    assert.equal(nearest(inner, roots)?.id, "inner");
    assert.equal(nearest(outer, roots)?.id, "outer");
  });

  test("resolves nothing for an object outside every registered subtree", (): void => {
    const parent: THREE.Object3D = new THREE.Object3D();
    parent.add(new THREE.Object3D());
    assert.equal(nearest(parent.children[0]!, new Map([[new THREE.Object3D(), entry("other")]])), undefined);
  });
});
