import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRigidGeometry } from "./IRigidGeometry";
import { readRigidDisplayedGeometry } from "./readRigidDisplayedGeometry";

test("reads a box geometry's topology and its exact local box", () => {
  const rigid: IRigidGeometry = readRigidDisplayedGeometry(new THREE.BoxGeometry(2, 1, 4));
  assert.deepEqual(rigid.localBox?.min.toArray(), [-1, -0.5, -2]);
  assert.deepEqual(rigid.localBox?.max.toArray(), [1, 0.5, 2]);
  assert.equal(rigid.topology?.closed, true);
  assert.equal(rigid.topology?.triangles.length, 36);
});

test("reads no local box for geometry that is not a box", () => {
  const rigid: IRigidGeometry = readRigidDisplayedGeometry(new THREE.SphereGeometry(1, 8, 6));
  assert.equal(rigid.localBox, null);
  assert.notEqual(rigid.topology, null);
});
