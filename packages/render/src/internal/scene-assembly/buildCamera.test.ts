import type { IAutoMovieCamera } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildCamera } from "./buildCamera";

test("builds a perspective camera with the declared lens and pose", () => {
  const declared: IAutoMovieCamera = {
    id: "cam",
    transform: { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, scale: { x: 1, y: 1, z: 1 } },
    fovY: 35,
    near: 0.05,
    far: 400,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 },
  };
  const camera: THREE.PerspectiveCamera = buildCamera(declared);
  assert.deepEqual([camera.fov, camera.aspect, camera.near, camera.far], [35, 1, 0.05, 400]);
  assert.deepEqual(camera.position.toArray(), [1, 2, 3]);
  assert.deepEqual(camera.quaternion.toArray(), [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  assert.deepEqual(camera.scale.toArray(), [1, 1, 1]);
});
