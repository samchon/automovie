import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IViewCameras } from "./IViewCameras";
import { perspectiveViewCamera } from "./perspectiveViewCamera";

test("creates the perspective camera once and sets its frustum each time", () => {
  const cameras: IViewCameras = {};
  const first: THREE.PerspectiveCamera = perspectiveViewCamera(cameras, 40, 1.5, 0.1, 100);
  assert.equal(cameras.perspective, first);
  assert.deepEqual([first.fov, first.aspect, first.near, first.far], [40, 1.5, 0.1, 100]);
  const second: THREE.PerspectiveCamera = perspectiveViewCamera(cameras, 60, 2, 1, 50);
  assert.equal(second, first);
  assert.deepEqual([second.fov, second.aspect, second.near, second.far], [60, 2, 1, 50]);
  // The projection follows the new frustum: element 5 is 1 / tan(fov / 2).
  assert.ok(Math.abs(second.projectionMatrix.elements[5]! - 1 / Math.tan(Math.PI / 6)) < 1e-12);
});
