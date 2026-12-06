import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aimLight } from "./aimLight";

describe("aimLight", (): void => {
  test("parents the target one metre down the light's local -Z and returns the light", (): void => {
    const light: THREE.DirectionalLight = new THREE.DirectionalLight();
    assert.equal(aimLight(light), light);
    assert.deepEqual(light.target.position.toArray(), [0, 0, -1]);
    assert.equal(light.target.parent, light);
  });

  test("aims a spot light along the rotation its transform carries", (): void => {
    const light: THREE.SpotLight = new THREE.SpotLight();
    light.position.set(0, 3, 0);
    light.rotation.set(0, Math.PI / 2, 0);
    aimLight(light);
    light.updateMatrixWorld(true);
    const aim: THREE.Vector3 = new THREE.Vector3();
    light.target.getWorldPosition(aim);
    assert.ok(Math.abs(aim.x - -1) < 1e-12);
    assert.ok(Math.abs(aim.y - 3) < 1e-12);
    assert.ok(Math.abs(aim.z) < 1e-12);
  });
});
