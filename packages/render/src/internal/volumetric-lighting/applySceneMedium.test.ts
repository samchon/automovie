import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySceneMedium } from "./applySceneMedium";
import { SCENE_MEDIUM_KEY } from "./SCENE_MEDIUM_KEY";

describe("applySceneMedium", (): void => {
  test("stores a copy of the three coefficients, so later edits to the declaration do not reach the scene", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const medium: IAutoMovieMedium = { scattering: 0.25, absorption: 0.5, anisotropy: -0.3 };
    applySceneMedium(scene, medium);
    const stored: IAutoMovieMedium = scene.userData[SCENE_MEDIUM_KEY];
    assert.notEqual(stored, medium);
    assert.deepEqual(stored, { scattering: 0.25, absorption: 0.5, anisotropy: -0.3 });
    medium.scattering = 9;
    assert.equal(scene.userData[SCENE_MEDIUM_KEY].scattering, 0.25);
  });

  test("removes the medium for null and for an absent declaration, leaving other scene data", (): void => {
    for (const absent of [null, undefined]) {
      const scene: THREE.Scene = new THREE.Scene();
      scene.userData.other = 1;
      applySceneMedium(scene, { scattering: 1, absorption: 1, anisotropy: 0 });
      applySceneMedium(scene, absent);
      assert.equal(SCENE_MEDIUM_KEY in scene.userData, false);
      assert.equal(scene.userData.other, 1);
    }
  });
});
