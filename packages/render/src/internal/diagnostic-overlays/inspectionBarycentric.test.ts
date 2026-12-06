import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectionBarycentric } from "./inspectionBarycentric";

const positions: number[] = [9, 9, 9, 9, 9, 9, 9, 9, 9, 0, 0, 0, 2, 0, 0, 0, 2, 0];

test("weighs a point by the corners of the indexed triangle", () => {
  assert.deepEqual(inspectionBarycentric(positions, 1, new THREE.Vector3(0, 0, 0)), [1, 0, 0]);
  assert.deepEqual(inspectionBarycentric(positions, 1, new THREE.Vector3(2, 0, 0)), [0, 1, 0]);
  assert.deepEqual(inspectionBarycentric(positions, 1, new THREE.Vector3(0.5, 0.5, 0)), [0.5, 0.25, 0.25]);
});

test("weighs a degenerate triangle wholly on its first corner", () => {
  assert.deepEqual(inspectionBarycentric(positions, 0, new THREE.Vector3(1, 1, 1)), [1, 0, 0]);
});
