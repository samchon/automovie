import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySceneEnvironment } from "./applySceneEnvironment";

const environment: IAutoMovieSceneEnvironment = {
  image: "studio",
  background: { r: 0.1, g: 0.2, b: 0.3, a: null, hex: null },
  intensity: 0.75,
  rotationDeg: 90,
  exposure: 1,
  toneMapping: "agx",
  shadows: { enabled: true, type: "pcf" },
};

describe("applySceneEnvironment", (): void => {
  test("lights and backs the scene with a resolved image, rotated about +Y by the authored degrees", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const ldr: THREE.Texture = new THREE.Texture();
    applySceneEnvironment(scene, environment, ldr);
    assert.equal(scene.environment, ldr);
    assert.equal(scene.background, ldr);
    assert.equal(ldr.mapping, THREE.EquirectangularReflectionMapping);
    // An 8-bit image is display-encoded; a float image holds linear radiance.
    assert.equal(ldr.colorSpace, THREE.SRGBColorSpace);
    assert.equal(scene.environmentIntensity, 0.75);
    assert.deepEqual(scene.environmentRotation.toArray().slice(0, 3), [0, Math.PI / 2, 0]);
    assert.deepEqual(scene.backgroundRotation.toArray().slice(0, 3), [0, Math.PI / 2, 0]);
    const hdr: THREE.DataTexture = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
    applySceneEnvironment(scene, environment, hdr);
    assert.equal(hdr.colorSpace, THREE.LinearSRGBColorSpace);
  });

  test("falls back to the solid background, or transparent black, when no image is resolved", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    applySceneEnvironment(scene, environment);
    assert.equal(scene.environment, null);
    assert.ok(scene.background instanceof THREE.Color);
    assert.deepEqual(scene.background.toArray(), [0.1, 0.2, 0.3]);
    // A declared image without a texture supplies no image lighting.
    applySceneEnvironment(scene, { ...environment, image: null, background: null }, new THREE.Texture());
    assert.equal(scene.environment, null);
    assert.equal(scene.background, null);
  });

  test("clears both slots for an absent environment and leaves intensity and rotation alone", (): void => {
    for (const absent of [null, undefined]) {
      const scene: THREE.Scene = new THREE.Scene();
      applySceneEnvironment(scene, environment, new THREE.Texture());
      applySceneEnvironment(scene, absent);
      assert.deepEqual([scene.environment, scene.background], [null, null]);
      assert.equal(scene.environmentIntensity, 0.75);
    }
  });
});
