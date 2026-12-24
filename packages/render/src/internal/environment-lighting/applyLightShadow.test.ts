import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLight } from "@automovie/interface";
import * as THREE from "three";

import { applyLightShadow } from "./applyLightShadow";

function light(value: object): IAutoMovieLight {
  return value as IAutoMovieLight;
}

const shadow = { mapSize: 512, bias: -0.001, normalBias: 0.02, near: 0.5, far: 40 };

describe("applyLightShadow", (): void => {
  test("retains a device-clamped map until the authored resolution changes", (): void => {
    const built: THREE.DirectionalLight = new THREE.DirectionalLight();
    const staged: IAutoMovieLight = light({ castShadow: true, shadow });
    applyLightShadow(built, staged);
    built.shadow.mapSize.setScalar(256);
    const map: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(256, 256);
    let disposals: number = 0;
    map.addEventListener("dispose", (): void => { ++disposals; });
    built.shadow.map = map;
    applyLightShadow(built, staged);
    applyLightShadow(built, light({ ...staged, shadow: { ...shadow, bias: 0 } }));
    assert.equal(disposals, 0);
    assert.equal(built.shadow.map, map);
    assert.equal(built.shadow.mapSize.width, 256);
    assert.equal(built.shadow.bias, 0);
    applyLightShadow(built, light({ ...staged, shadow: { ...shadow, mapSize: 128 } }));
    assert.equal(disposals, 1);
    assert.equal(built.shadow.map, null);
    assert.equal(built.shadow.mapSize.width, 128);
    built.dispose();
  });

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

  test("writes to the fitted shadow that the first casting without bounds brings", (): void => {
    const built: THREE.DirectionalLight = new THREE.DirectionalLight();
    applyLightShadow(built, light({ castShadow: true, shadow }));
    assert.deepEqual([built.shadow.mapSize.x, built.shadow.bias], [512, -0.001]);
  });

  test("hands the size of the source to a plain map only, a blur in texels to any other", (): void => {
    const built: THREE.SpotLight = new THREE.SpotLight();
    applyLightShadow(built, light({ castShadow: true, shadow: { ...shadow, sourceSize: 0.3 } }));
    assert.equal(built.shadow.radius, 1);
    const map: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
    map.depthTexture = new THREE.DepthTexture(4, 4);
    built.shadow.map = map;
    assert.equal(built.shadow.radius, -0.3);
    map.depthTexture.compareFunction = THREE.LessEqualCompare;
    assert.equal(built.shadow.radius, 1);
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
    applyLightShadow(sun, light({ castShadow: true, shadow: { ...shadow, sourceSize: 90 } }));
    sun.shadow.map = new THREE.WebGLRenderTarget(4, 4);
    sun.shadow.map.depthTexture = new THREE.DepthTexture(4, 4);
    assert.ok(Math.abs(sun.shadow.radius + 2) < 1e-12);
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
