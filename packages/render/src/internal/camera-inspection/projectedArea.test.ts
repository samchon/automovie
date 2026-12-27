import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { projectedArea } from "./projectedArea";

test("measures the projected area of the counted polygon by the shoelace", () => {
  const square: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(1, 1, 0),
    new THREE.Vector3(0, 1, 0),
  ];
  const scratch: THREE.Vector3[] = square.map((): THREE.Vector3 => new THREE.Vector3());
  assert.equal(projectedArea(square, 4, new THREE.Matrix4(), scratch), 1);
  assert.equal(projectedArea(square, 4, new THREE.Matrix4().makeScale(2, 3, 1), scratch), 6);
  // The first three vertices make half the square, whatever their winding.
  assert.equal(projectedArea(square.slice().reverse(), 3, new THREE.Matrix4(), scratch), 0.5);
});
