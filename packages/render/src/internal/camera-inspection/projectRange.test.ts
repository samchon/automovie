import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";
import { projectNearClippedRange } from "./projectNearClippedRange";
import { projectRange } from "./projectRange";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

test("projects every box corner in front of the camera to its device range", () => {
  const scale: THREE.Matrix4 = new THREE.Matrix4().makeScale(0.5, 2, 1);
  const range: ICameraOcclusionDrawRange | undefined = projectRange(
    new THREE.Box3(new THREE.Vector3(-1, -0.25, 0), new THREE.Vector3(2, 0.5, 0.5)),
    scale,
  );
  assert.ok(range !== undefined);
  assert.deepEqual(range.min.toArray(), [-0.5, -0.5, 0]);
  assert.deepEqual(range.max.toArray(), [1, 1, 0.5]);
  assert.equal(projectRange(new THREE.Box3(), scale), undefined);
});

test("clips a box crossing the near plane at that plane", () => {
  // fov 90 and aspect 1 put x / -z on the device x axis; near 1, far 10.
  const projection: THREE.Matrix4 = new THREE.PerspectiveCamera(90, 1, 1, 10).projectionMatrix;
  const bounds: THREE.Box3 = new THREE.Box3(new THREE.Vector3(-1, -1, -5), new THREE.Vector3(1, 1, 0.5));
  for (const range of [projectRange(bounds, projection), projectNearClippedRange(bounds, projection)]) {
    assert.ok(range !== undefined);
    near(range.min.x, -1);
    near(range.max.x, 1);
    near(range.min.z, -1);
    // z = -5 maps to ((11 / 9) * 5 - 20 / 9) / 5 = 7 / 9.
    near(range.max.z, 7 / 9);
  }
});
