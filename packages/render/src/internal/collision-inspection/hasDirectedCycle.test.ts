import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasDirectedCycle } from "./hasDirectedCycle";

const values: THREE.Vector3[] = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
];
// A consistently wound tetrahedron walks every edge once each way.
const tetrahedron: number[] = [0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2];

test("finds a closed, consistently wound shell", () => {
  assert.equal(hasDirectedCycle({ values, triangles: new Uint32Array(tetrahedron) }), true);
});

test("welds duplicate vertices at one position before balancing edges", () => {
  const welded: THREE.Vector3[] = [...values, new THREE.Vector3(0, 0, 1)];
  const triangles: number[] = [0, 2, 1, 0, 1, 4, 1, 2, 3, 0, 3, 2];
  assert.equal(hasDirectedCycle({ values: welded, triangles: new Uint32Array(triangles) }), true);
});

test("refuses an open shell, too few triangles, a degenerate face or unsafe coordinates", () => {
  assert.equal(hasDirectedCycle({ values, triangles: new Uint32Array(tetrahedron.slice(0, 9)) }), false);
  assert.equal(hasDirectedCycle({ values, triangles: new Uint32Array([...tetrahedron.slice(0, 9), 0, 0, 1]) }), false);
  const unsafe: THREE.Vector3[] = [...values.slice(0, 3), new THREE.Vector3(0, 0, Infinity)];
  assert.equal(hasDirectedCycle({ values: unsafe, triangles: new Uint32Array(tetrahedron) }), false);
});
