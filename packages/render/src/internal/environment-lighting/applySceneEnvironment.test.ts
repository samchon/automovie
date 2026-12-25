import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { listDrawFaults } from "../draw-faults/listDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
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

  test("reads an image as the scene states it, then as its loader did, then by its storage", (): void => {
    const rows: readonly (readonly [
      IAutoMovieSceneEnvironment["imageColorSpace"],
      THREE.ColorSpace,
      THREE.ColorSpace,
    ])[] = [
      [undefined, THREE.NoColorSpace, THREE.SRGBColorSpace],
      [undefined, THREE.LinearSRGBColorSpace, THREE.LinearSRGBColorSpace],
      ["linear", THREE.SRGBColorSpace, THREE.LinearSRGBColorSpace],
      ["srgb", THREE.LinearSRGBColorSpace, THREE.SRGBColorSpace],
      [null, THREE.SRGBColorSpace, THREE.SRGBColorSpace],
    ];
    for (const [imageColorSpace, loaded, drawn] of rows) {
      const texture: THREE.Texture = new THREE.Texture();
      texture.colorSpace = loaded;
      applySceneEnvironment(new THREE.Scene(), { ...environment, imageColorSpace }, texture);
      assert.equal(texture.colorSpace, drawn, `${imageColorSpace} over ${loaded}`);
    }
  });

  test("tells a profile of the image until the scene states how it is read", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const texture: THREE.Texture = new THREE.Texture();
    setDrawFault(texture, { code: "texture-profile", about: "studio", message: "a wide profile", category: "warning" });
    applySceneEnvironment(scene, environment, texture);
    assert.deepEqual(readDrawFaults(scene).map(({ about }) => about), ["studio"]);
    applySceneEnvironment(scene, { ...environment, imageColorSpace: "srgb" }, texture);
    assert.deepEqual(readDrawFaults(scene), []);
  });

  test("decodes a deep sRGB image once to the light of its 8-bit copy", (): void => {
    const encoded: number[] = [0.5, 0.02, 1, 0.5];
    const deep: THREE.DataTexture = new THREE.DataTexture(
      Uint16Array.from(encoded, (value: number): number => THREE.DataUtils.toHalfFloat(value)),
      1, 1, THREE.RGBAFormat, THREE.HalfFloatType,
    );
    const before: THREE.Texture = deep.clone();
    const stated: IAutoMovieSceneEnvironment = { ...environment, imageColorSpace: "srgb" };
    applySceneEnvironment(new THREE.Scene(), stated, deep);
    const copy: THREE.Texture = deep.clone();
    applySceneEnvironment(new THREE.Scene(), stated, deep);
    applySceneEnvironment(new THREE.Scene(), stated, copy);
    applySceneEnvironment(new THREE.Scene(), stated, before);
    // A clone of the undecoded image is decoded for itself, to the same light.
    assert.deepEqual((before as THREE.DataTexture).image.data, deep.image.data);
    assert.equal(copy.source, deep.source);
    assert.equal(deep.colorSpace, THREE.LinearSRGBColorSpace);
    const light: THREE.Color = new THREE.Color().setRGB(0.5, 0.02, 1, THREE.SRGBColorSpace);
    const texels: number[] = [...(deep.image.data as Uint16Array)].map(THREE.DataUtils.fromHalfFloat);
    [light.r, light.g, light.b, 0.5].forEach((value: number, i: number): void => {
      assert.ok(Math.abs(texels[i]! - value) <= 0.001 * value, `${texels[i]} for ${value}`);
    });
  });

  test("tilts the image after its turn about the vertical", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const half: number = Math.SQRT1_2;
    applySceneEnvironment(
      scene,
      { ...environment, rotation: { x: half, y: 0, z: 0, w: half } },
      new THREE.Texture(),
    );
    // The zenith goes to +Z; what the turn put on +X stays there.
    for (const [from, to] of [[[0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]]] as const) {
      const turned: THREE.Vector3 = new THREE.Vector3(...from).applyEuler(scene.environmentRotation);
      assert.ok(turned.distanceTo(new THREE.Vector3(...to)) < 1e-6, turned.toArray().join());
    }
    assert.ok(scene.backgroundRotation.equals(scene.environmentRotation));
  });

  test("draws the background colour for a named image that was not loaded, and names the image", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    applySceneEnvironment(scene, environment);
    assert.equal(scene.environment, null);
    assert.ok(scene.background instanceof THREE.Color);
    assert.deepEqual(scene.background.toArray(), [0.1, 0.2, 0.3]);
    const [fault, ...others] = listDrawFaults(scene).findings;
    assert.deepEqual([fault?.code, others.length], ["environment-missing", 0]);
    assert.match(fault!.message, /"studio", which was not loaded/u);
    applySceneEnvironment(scene, environment, new THREE.Texture());
    assert.deepEqual(listDrawFaults(scene).findings, []);
  });

  test("shows the solid background, or transparent black, of an environment without an image", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    applySceneEnvironment(scene, { ...environment, image: null });
    assert.equal(scene.environment, null);
    assert.ok(scene.background instanceof THREE.Color);
    assert.deepEqual(scene.background.toArray(), [0.1, 0.2, 0.3]);
    // A texture no environment names lights nothing.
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
