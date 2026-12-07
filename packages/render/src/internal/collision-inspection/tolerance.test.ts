import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { tolerance } from "./tolerance";

test("adds thirty-two float32 ulps at the largest coordinate, at least unit scale, to the error", () => {
  const ulps: number = 32 * 2 ** -23;
  assert.equal(tolerance(0), ulps);
  assert.equal(tolerance(0.5, new THREE.Vector3(0.1, -0.2, 0.3)), 0.5 + ulps);
  assert.equal(tolerance(0, new THREE.Vector3(0, -8, 2), new THREE.Vector3(4, 0, 0)), 8 * ulps);
});
