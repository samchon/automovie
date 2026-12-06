import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aimInspectionCamera } from "./aimInspectionCamera";

describe("aimInspectionCamera", (): void => {
  test("places the camera, sets its up and looks at the target with a fresh world matrix", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    aimInspectionCamera(camera, { x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.deepEqual(camera.position.toArray(), [0, 0, 5]);
    assert.deepEqual(camera.up.toArray(), [0, 1, 0]);
    const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
    assert.ok(Math.abs(forward.z + 1) < 1e-12);
    assert.ok(Math.abs(forward.x) + Math.abs(forward.y) < 1e-12);
    assert.equal(camera.matrixWorld.elements[14], 5);
  });
});
