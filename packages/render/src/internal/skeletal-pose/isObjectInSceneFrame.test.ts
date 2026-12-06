import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isObjectInSceneFrame } from "./isObjectInSceneFrame";

describe("isObjectInSceneFrame", (): void => {
  test("frames a point inside the picture and between the clip planes", (): void => {
    // A 90-degree square lens 3 m from the plane z = 0 sees x and y within 3 m.
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.5, 10);
    camera.position.set(0, 0, 3);
    camera.updateMatrixWorld(true);
    assert.deepEqual(
      isObjectInSceneFrame(camera, [
        { x: 0, y: 0, z: 0 },
        { x: 2.9, y: -2.9, z: 0 },
        { x: 3.1, y: 0, z: 0 },
        { x: 0, y: 3.1, z: 0 },
        // Behind the near plane and beyond the far one.
        { x: 0, y: 0, z: 2.75 },
        { x: 0, y: 0, z: -7.5 },
      ]),
      [true, true, false, false, false, false],
    );
  });
});
