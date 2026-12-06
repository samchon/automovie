import type { IAutoMovieLight } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyLightShadow } from "./applyLightShadow";

function light(value: object): IAutoMovieLight {
  return value as IAutoMovieLight;
}

const shadow = { mapSize: 512, bias: -0.001, normalBias: 0.02, near: 0.5, far: 40 };

describe("applyLightShadow", (): void => {
  test("copies the authored shadow map, bias and camera range onto a shadow-capable light", (): void => {
    const built: THREE.SpotLight = new THREE.SpotLight();
    applyLightShadow(built, light({ castShadow: true, shadow }));
    assert.equal(built.castShadow, true);
    assert.deepEqual(built.shadow.mapSize.toArray(), [512, 512]);
    assert.equal(built.shadow.bias, -0.001);
    assert.equal(built.shadow.normalBias, 0.02);
    assert.equal(built.shadow.camera.near, 0.5);
    assert.equal(built.shadow.camera.far, 40);
  });

  test("casts no shadow unless the light asks, and keeps the stock shadow without an authored one", (): void => {
    const built: THREE.DirectionalLight = new THREE.DirectionalLight();
    const stock: number = built.shadow.mapSize.x;
    built.castShadow = true;
    applyLightShadow(built, light({}));
    assert.equal(built.castShadow, false);
    assert.equal(built.shadow.mapSize.x, stock);
  });

  test("sets only the cast flag on a light that has no shadow", (): void => {
    const built: THREE.AmbientLight = new THREE.AmbientLight();
    applyLightShadow(built, light({ castShadow: true, shadow }));
    assert.equal(built.castShadow, true);
  });
});
