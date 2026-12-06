import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ancestors } from "./ancestors";
import { sameAncestors } from "./sameAncestors";

test("lists an object's ancestors nearest first, and a root has none", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const leaf: THREE.Object3D = new THREE.Object3D();
  scene.add(group);
  group.add(leaf);
  assert.deepEqual(ancestors(leaf), [group, scene]);
  assert.deepEqual(ancestors(scene), []);
});

test("an object keeps its ancestors only while the whole chain to its root is unchanged", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const other: THREE.Group = new THREE.Group();
  const leaf: THREE.Object3D = new THREE.Object3D();
  scene.add(group, other);
  group.add(leaf);
  assert.equal(sameAncestors(leaf, [group, scene]), true);
  // A prefix is not the chain: the recorded root must be the real root.
  assert.equal(sameAncestors(leaf, [group]), false);
  other.add(leaf);
  assert.equal(sameAncestors(leaf, [group, scene]), false);
  assert.equal(sameAncestors(new THREE.Object3D(), []), true);
});
