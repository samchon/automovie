import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieLight, IAutoMovieLightPattern } from "@automovie/interface";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildLight } from "../environment-lighting/buildLight";
import { createSceneSubtreeRetirement } from "../scene-assembly/createSceneSubtreeRetirement";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { attachSceneLightPatterns } from "./attachSceneLightPatterns";
import { bindLightPattern } from "./bindLightPattern";
import { createLightPatternStore } from "./createLightPatternStore";
import { installLightPatterns } from "./installLightPatterns";
import { withLightPatternStore } from "./withLightPatternStore";
import { withSceneLightPatterns } from "./withSceneLightPatterns";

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
      assert.ok(storeA.texture !== storeB.texture, "stores must own distinct textures");

      // Scoped activation swaps ShaderLib live handles cleanly and restores afterward.
      installLightPatterns(storeA);
      withLightPatternStore(storeB, (): void => {
        assert.ok(
          THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] === storeB.texture,
          "expected ShaderLib map handle to point to storeB inside scope",
        );
      });
      assert.ok(
        THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] === storeA.texture,
        "expected ShaderLib map handle to restore to storeA after scope",
      );

      // Disposing storeA releases its light, frees the 256x256x8 backing buffer, and detaches ShaderLib.
      storeA.dispose();
      assert.equal(storeA.activeCount, 0);
      assert.equal(lightA.decay, 2);
      assert.equal(storeA.texture.image.width, 1);
      assert.ok(
        THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] ===
          EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
        "expected ShaderLib map handle to reset to fallback texture on dispose",
      );
      assert.equal(storeB.activeCount, 1);
    } finally {
      storeA.dispose();
      storeB.dispose();
    }
  });

  test("recomputes on in-place pattern mutations and retries after a failed fill", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.PointLight = new THREE.PointLight();
      const shares: number[][] = [[1, 0]];
      const mutable: IAutoMovieLightPattern = {
        distribution: { polar: [0, 180], shares },
      };
      bindLightPattern(store, light, mutable, Math.PI);
      const afterFirst: number = store.texture.version;
      bindLightPattern(store, light, mutable, Math.PI);
      assert.equal(store.texture.version, afterFirst);
      // In-place mutation must invalidate the value snapshot and rewrite texels.
      shares[0]![0] = 0.5;
      bindLightPattern(store, light, mutable, Math.PI);
      assert.equal(store.texture.version, afterFirst + 1);

      // A failed fill must not commit a cache snapshot suppressing a retry.
      let shouldThrow: boolean = true;
      const flaky: IAutoMovieLightPattern = {
        distribution: {
          polar: [0, 180],
          shares: [
            new Proxy([1, 0], {
              get(target: number[], prop: string | symbol): unknown {
                if (shouldThrow && prop === "0") throw new Error("transient read failure");
                return Reflect.get(target, prop);
              },
            }),
          ],
        },
      };
      const light2: THREE.PointLight = new THREE.PointLight();
      assert.throws((): void => bindLightPattern(store, light2, flaky, Math.PI), /transient/u);
      shouldThrow = false;
      const beforeRetry: number = store.texture.version;
      bindLightPattern(store, light2, flaky, Math.PI);
      assert.equal(store.texture.version, beforeRetry + 1);
    } finally {
      store.dispose();
    }
  });

  test("shares one slot table across model and scene lights, keeps Object3D.copy safe, and retires with subtree", (): void => {
    const declared: IAutoMovieLight = {
      type: "point",
      id: "lamp",
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 4,
      range: 8,
      transform: {
        translation: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      distribution: { polar: [0, 180], shares: [[1, 0]] },
    };
    const scene: THREE.Scene = new THREE.Scene();
    const store: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(scene, store);
    // Simulate a model light built before scene attachment alongside a scene light.
    const modelLight: THREE.Light = buildLight(declared);
    const sceneLight: THREE.Light = buildLight({ ...declared, id: "scene-lamp" }, store);
    scene.add(modelLight, sceneLight);

    // Object3D.copy serializes `userData`; non-enumerable symbol ownership must never throw.
    const copiedLight: THREE.Light = modelLight.clone();
    const copiedScene: THREE.Scene = scene.clone();
    assert.ok(copiedLight instanceof THREE.PointLight);
    assert.ok(copiedScene instanceof THREE.Scene);

    // Drawing the scene binds both model and scene lights into distinct slots of the single store.
    withSceneLightPatterns(scene, (active): void => {
      assert.ok(active === store, "expected scene store to be active");
      assert.equal(store.activeCount, 2);
      const slotA: number = Math.floor((modelLight as THREE.PointLight).decay / 4) - 1;
      const slotB: number = Math.floor((sceneLight as THREE.PointLight).decay / 4) - 1;
      assert.ok(slotA >= 0 && slotB >= 0 && slotA !== slotB);
      assert.ok(
        THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] === store.texture,
        "expected ShaderLib map handle to point to shared scene store during draw",
      );
    });
    // Outside draw scope, ShaderLib is restored to fallback.
    assert.ok(
      THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] ===
        EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
      "expected ShaderLib map handle restored after scoped draw",
    );

    // Subtree retirement disposes the scene store and releases both lights.
    const retire: () => void = createSceneSubtreeRetirement(scene);
    retire();
    assert.equal(store.activeCount, 0);
    assert.equal((modelLight as THREE.PointLight).decay, 2);
    assert.equal((sceneLight as THREE.PointLight).decay, 2);
    assert.equal(store.texture.image.width, 1);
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
        assert.ok(
          copy.automovieLightMaps.value[0] === store.texture,
          "expected cloned material uniforms to share store texture",
        );
        assert.equal(copy.automovieLightPlaces.value.length, store.places.length);
        for (const [index, place] of store.places.entries())
          assert.ok(
            copy.automovieLightPlaces.value[index] === place,
            `expected slot ${index} matrix to share store identity`,
          );
      }
    } finally {
      store.dispose();
    }
  });
});
