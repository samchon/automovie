import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { leaves } from "./leaves";

const sides: THREE.Plane[] = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), 1),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1),
];

test("finds a counted vertex outside a side beyond the slack", () => {
  const polygon: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(1.5, 0, 0)];
  assert.equal(leaves(polygon, 2, sides, 0.1), true);
  assert.equal(leaves(polygon, 2, sides, 1), false);
});

test("ignores vertices past the count and points on or inside every side", () => {
  const polygon: THREE.Vector3[] = [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(9, 0, 0)];
  assert.equal(leaves(polygon, 2, sides, 0), false);
});
