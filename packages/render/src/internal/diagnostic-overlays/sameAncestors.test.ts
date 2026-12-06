import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameAncestors } from "./sameAncestors";

describe("sameAncestors", (): void => {
  const root: THREE.Group = new THREE.Group();
  const middle: THREE.Group = new THREE.Group();
  const leaf: THREE.Object3D = new THREE.Object3D();
  root.add(middle);
  middle.add(leaf);

  test("accepts the exact chain, nearest first", (): void => {
    assert.equal(sameAncestors(leaf, [middle, root]), true);
    assert.equal(sameAncestors(root, []), true);
  });

  test("refuses a missing, extra or reordered ancestor", (): void => {
    assert.equal(sameAncestors(leaf, [middle]), false);
    assert.equal(sameAncestors(leaf, [middle, root, new THREE.Group()]), false);
    assert.equal(sameAncestors(leaf, [root, middle]), false);
    assert.equal(sameAncestors(leaf, []), false);
  });
});
