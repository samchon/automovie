import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieLightPattern } from "@automovie/interface";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { bindLightPattern } from "./bindLightPattern";
import { createLightPatternStore } from "./createLightPatternStore";
import { installLightPatterns } from "./installLightPatterns";
import { withLightPatternStore } from "./withLightPatternStore";

const pattern: IAutoMovieLightPattern = { distribution: { polar: [0, 180], shares: [[1, 0]] } };

describe("bindLightPattern", (): void => {
  test("shares the light's own world matrix with its slot, and takes both back", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.PointLight = new THREE.PointLight();
      bindLightPattern(store, light, pattern, Math.PI);
      const slot: number = Math.floor(light.decay / 4) - 1;
      assert.equal(light.decay % 4, 2);
      light.position.set(1, 2, 3);
      light.updateMatrixWorld();
      assert.deepEqual(store.places[slot]!.elements.slice(12, 15), [1, 2, 3]);
      bindLightPattern(store, light, {}, Math.PI);
      assert.equal(light.decay, 2);
      assert.notEqual(light.matrixWorld, store.places[slot]);
      assert.equal(store.activeCount, 0);
    } finally {
      store.dispose();
    }
  });

  test("writes the map again only for another pattern or reach", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.SpotLight = new THREE.SpotLight();
      const { texture } = store;
      bindLightPattern(store, light, pattern, 1);
      const version: number = texture.version;
      bindLightPattern(store, light, pattern, 1);
      assert.equal(texture.version, version);
      bindLightPattern(store, light, pattern, 0.5);
      assert.equal(texture.version, version + 1);
      light.dispose();
      assert.equal(store.activeCount, 0);
    } finally {
      store.dispose();
    }
  });

  test("draws a light that finds no slot plainly and names it", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const lights: THREE.PointLight[] = store.places.map(
        (): THREE.PointLight => new THREE.PointLight(),
      );
      for (const light of lights) bindLightPattern(store, light, pattern, Math.PI);
      const last: THREE.PointLight = new THREE.PointLight();
      bindLightPattern(store, last, pattern, Math.PI);
      assert.equal(last.decay, 2);
      assert.deepEqual(readDrawFaults(last).map(({ code }): string => code), ["light-pattern"]);
      lights[0]!.dispose();
      bindLightPattern(store, last, pattern, Math.PI);
      assert.ok(last.decay > 4);
      assert.deepEqual(readDrawFaults(last), []);
      for (const light of [...lights.slice(1), last]) light.dispose();
      assert.equal(store.activeCount, 0);
    } finally {
      store.dispose();
    }
  });

  test("isolates independent stores and releases all lights and backing texels on dispose", (): void => {
    const storeA: ILightPatternStore = createLightPatternStore();
    const storeB: ILightPatternStore = createLightPatternStore();
    try {
      const lightA: THREE.PointLight = new THREE.PointLight();
      const lightB: THREE.PointLight = new THREE.PointLight();
      bindLightPattern(storeA, lightA, pattern, Math.PI);
      bindLightPattern(storeB, lightB, pattern, Math.PI);
      assert.equal(storeA.activeCount, 1);
      assert.equal(storeB.activeCount, 1);
      assert.notEqual(storeA.texture, storeB.texture);

      // Scoped activation swaps ShaderLib live handles cleanly and restores afterward.
      installLightPatterns(storeA);
      withLightPatternStore(storeB, (): void => {
        assert.equal(THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0], storeB.texture);
      });
      assert.equal(THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0], storeA.texture);

      // Disposing storeA releases its light, frees the 256x256x8 backing buffer, and detaches ShaderLib.
      storeA.dispose();
      assert.equal(storeA.activeCount, 0);
      assert.equal(lightA.decay, 2);
      assert.equal(storeA.texture.image.width, 1);
      assert.equal(
        THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0],
        EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
      );
      assert.equal(storeB.activeCount, 1);
    } finally {
      storeA.dispose();
      storeB.dispose();
    }
  });

  test("reaches every lit program once, with one texture for all materials", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      installLightPatterns(store);
      installLightPatterns(store);
      const chunk: string = THREE.ShaderChunk.lights_pars_begin;
      assert.equal(chunk.split("vec3 lightPattern(").length, 2);
      assert.equal(chunk.split("light.color *= lightPattern(").length, 3);
      for (const { uniforms } of [THREE.ShaderLib.physical, THREE.ShaderLib.lambert]) {
        const copy = THREE.UniformsUtils.clone(uniforms);
        assert.equal(copy.automovieLightMaps.value.length, 1);
        assert.equal(copy.automovieLightMaps.value[0], store.texture);
        assert.equal(copy.automovieLightPlaces.value.length, store.places.length);
        for (const [index, place] of store.places.entries())
          assert.equal(copy.automovieLightPlaces.value[index], place);
      }
    } finally {
      store.dispose();
    }
  });
});
