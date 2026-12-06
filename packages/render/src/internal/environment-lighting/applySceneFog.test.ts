import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySceneFog } from "./applySceneFog";

describe("applySceneFog", (): void => {
  test("installs exponential fog of the film density and linear colour", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    applySceneFog(scene, {
      density: 0.125,
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
    });
    assert.ok(scene.fog instanceof THREE.FogExp2);
    assert.equal(scene.fog.density, 0.125);
    // The components are written as given, with no sRGB conversion.
    assert.deepEqual(scene.fog.color.toArray(), [0.25, 0.5, 0.75]);
  });

  test("clears earlier fog for an absent one, null or undefined", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    for (const absent of [null, undefined]) {
      applySceneFog(scene, {
        density: 0.125,
        color: { r: 0, g: 0, b: 0, a: null, hex: null },
      });
      applySceneFog(scene, absent);
      assert.equal(scene.fog, null, String(absent));
    }
  });
});
