import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import { frameInspectionRay } from "./frameInspectionRay";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

test("casts the centre pixel from the near plane to the far plane along the view", () => {
  // fov 90: the near plane at 1 and the far plane at 11 along -z.
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 1, 11);
  const ray: IInspectionFrameRay | null = frameInspectionRay(camera, 0, 0);
  assert.ok(ray !== null);
  ray.origin.forEach((value: number, axis: number): void => near(value, [0, 0, -1][axis]!));
  ray.direction.forEach((value: number, axis: number): void => near(value, [0, 0, -1][axis]!));
  near(ray.travel, 10);
  near(ray.along, 1);
  near(ray.originDepth, 1);
  near(ray.depth(new THREE.Vector3(3, 0, -5)), 5);
});

test("casts a corner pixel through the frustum corner", () => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 1, 11);
  camera.position.set(0, 0, 2);
  camera.updateMatrixWorld();
  const ray: IInspectionFrameRay | null = frameInspectionRay(camera, 1, 1);
  assert.ok(ray !== null);
  // At distance 1 the fov-90 frustum corner is (1, 1); from the eye at z = 2.
  ray.origin.forEach((value: number, axis: number): void => near(value, [1, 1, 1][axis]!));
  near(ray.along, 1 / Math.sqrt(3));
  near(ray.originDepth, 1);
});
