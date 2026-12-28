import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type {
  IAutoMovieLight,
  IAutoMovieLightPattern,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildLight } from "../environment-lighting/buildLight";
import { buildScene } from "../scene-assembly/buildScene";
import { createSceneSubtreeRetirement } from "../scene-assembly/createSceneSubtreeRetirement";
import { sceneFixture } from "../test/engine/sceneFixture";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { attachSceneLightPatterns } from "./attachSceneLightPatterns";
import { bindLightPattern } from "./bindLightPattern";
import { createLightPatternStore } from "./createLightPatternStore";
import { installLightPatterns } from "./installLightPatterns";
import { readLightPatternSpec } from "./readLightPatternSpec";
import { syncSceneLightPatterns } from "./syncSceneLightPatterns";
import { withLightPatternStore } from "./withLightPatternStore";
import { withSceneLightPatterns } from "./withSceneLightPatterns";

const pattern: IAutoMovieLightPattern = { distribution: { polar: [0, 180], shares: [[1, 0]] } };

describe("bindLightPattern", (): void => {
  test("skips fixed sample tables across writes and scene syncs until the inputs change", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.SpotLight = new THREE.SpotLight();
      let reads: number = 0;
      function tracked<T>(values: T[]): readonly T[] {
        return new Proxy(Object.freeze(values), {
          get(target, key): unknown {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key);
          },
        });
      }
      const red = Object.freeze({ r: 1, g: 0, b: 0, a: null, hex: null });
      const distribution = {
        polar: tracked([0, 180]),
        azimuth: tracked([0, 90]),
        shares: tracked([tracked([1, 0]), tracked([0.5])]),
      };
      const picture = { halfAngle: 45, columns: 2, colors: tracked([red, red, red, red]) };
      const declared: IAutoMovieLightPattern = { distribution, picture };
      const spec = { pattern: declared, reach: 1, baseDecay: 2 };
      bindLightPattern(store, light, declared, 1);
      const version: number = store.texture.version;
      const faults = readDrawFaults(light);
      assert.equal(faults.length, 1);
      const counts: number[] = [];
      for (const frames of [8, 16]) {
        reads = 0;
        for (let i: number = 0; i < frames; ++i) {
          bindLightPattern(store, light, declared, 1);
          syncSceneLightPatterns([{ light, spec }], store);
        }
        counts.push(reads);
        assert.equal(store.texture.version, version);
        assert.deepEqual(readDrawFaults(light), faults);
      }
      picture.halfAngle = 30;
      reads = 0;
      bindLightPattern(store, light, declared, 1);
      assert.ok(reads > 0);
      assert.equal(store.texture.version, version + 1);
      distribution.shares = tracked([tracked([1, 0]), tracked([0.5, 1])]);
      bindLightPattern(store, light, declared, 1);
      assert.equal(store.texture.version, version + 2);
      assert.deepEqual(readDrawFaults(light), []);
      assert.deepEqual(counts, [0, 0]);
    } finally {
      store.dispose();
    }
  });

  test("detects mutable rows and getter colors inside frozen containers", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.PointLight = new THREE.PointLight();
      let red: number = 1;
      const color = Object.freeze({ get r(): number { return red; }, g: 1, b: 1, a: null, hex: null });
      const row: number[] = [1, 0];
      const declared: IAutoMovieLightPattern = {
        picture: { halfAngle: 45, columns: 1, colors: Object.freeze([color]) },
        distribution: { polar: Object.freeze([0, 180]), shares: Object.freeze([row]) },
      };
      bindLightPattern(store, light, declared, 1);
      const version: number = store.texture.version;
      red = 0.5;
      bindLightPattern(store, light, declared, 1);
      assert.equal(store.texture.version, version + 1);
      row[0] = 0.25;
      bindLightPattern(store, light, declared, 1);
      assert.equal(store.texture.version, version + 2);
    } finally {
      store.dispose();
    }
  });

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

  test("names once what a distribution leaves out, also when it binds the same again", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.PointLight = new THREE.PointLight();
      const short: IAutoMovieLightPattern = { distribution: { polar: [0, 90, 180], shares: [[1]] } };
      for (const bound of [short, short]) {
        bindLightPattern(store, light, bound, Math.PI);
        assert.deepEqual(
          readDrawFaults(light).map(({ code, about }): unknown[] => [code, about]),
          [["light-pattern", "distribution"]],
        );
      }
      assert.ok(light.decay > 4);
      bindLightPattern(store, light, pattern, Math.PI);
      assert.deepEqual(readDrawFaults(light), []);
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

  test("recomputes on in-place pattern mutations and stages atomically on failed fills", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    const freshStore: ILightPatternStore = createLightPatternStore();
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

      // Snapshot slot 0 live texels from pattern A before attempting a mid-fill failing update.
      const layerSize: number = LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE * 4;
      const liveData: Uint16Array = store.texture.image.data as Uint16Array;
      const savedA: Uint16Array = new Uint16Array(liveData.subarray(0, layerSize));
      const versionBeforeFail: number = store.texture.version;

      let shouldThrow: boolean = true;
      let readCount: number = 0;
      const flakyB: IAutoMovieLightPattern = {
        distribution: {
          polar: [0, 180],
          shares: [
            new Proxy([0.25, 0.75], {
              get(target: number[], prop: string | symbol): unknown {
                if (shouldThrow && prop === "0") {
                  ++readCount;
                  if (readCount > 500) throw new Error("mid-fill failure");
                }
                return Reflect.get(target, prop);
              },
            }),
          ],
        },
      };

      // Failed update must leave all live A texels intact and version unchanged.
      assert.throws((): void => bindLightPattern(store, light, flakyB, Math.PI), /mid-fill failure/u);
      assert.equal(store.texture.version, versionBeforeFail);
      assert.equal(store.activeCount, 1);
      for (let i: number = 0; i < layerSize; ++i)
        if (liveData[i] !== savedA[i])
          assert.fail(`live texel ${i} was mutated by failed update: ${liveData[i]} !== ${savedA[i]}`);

      // Failed first bind must consume 0 slots, allocate no GPU buffer, and leave light untouched.
      const light2: THREE.PointLight = new THREE.PointLight();
      const origMatrix: THREE.Matrix4 = light2.matrixWorld;
      readCount = 0;
      assert.throws(
        (): void => bindLightPattern(freshStore, light2, flakyB, Math.PI),
        /mid-fill failure/u,
      );
      assert.equal(freshStore.activeCount, 0);
      assert.equal(freshStore.texture.image.width, 1);
      assert.equal(light2.decay, 2);
      assert.ok(light2.matrixWorld === origMatrix, "failed first bind must not replace matrixWorld");

      // Retrying after transient failure resolves must succeed cleanly on both stores.
      shouldThrow = false;
      bindLightPattern(store, light, flakyB, Math.PI);
      assert.equal(store.texture.version, versionBeforeFail + 1);
      bindLightPattern(freshStore, light2, flakyB, Math.PI);
      assert.equal(freshStore.activeCount, 1);
      assert.equal(freshStore.texture.image.width, LIGHT_PATTERN_EDGE);
    } finally {
      store.dispose();
      freshStore.dispose();
    }
  });

  test("transfers ownership cleanly across scenes when destination draws first and disposes in any order", (): void => {
    const declared: IAutoMovieLight = {
      type: "point",
      id: "roaming-lamp",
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

    // Order 1: draw destination B before A syncs, dispose A then B.
    const sceneA1: THREE.Scene = new THREE.Scene();
    const sceneB1: THREE.Scene = new THREE.Scene();
    const storeA1: ILightPatternStore = createLightPatternStore();
    const storeB1: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(sceneA1, storeA1);
    attachSceneLightPatterns(sceneB1, storeB1);
    const roaming1: THREE.PointLight = buildLight(declared) as THREE.PointLight;
    const anchorB1: THREE.PointLight = buildLight({ ...declared, id: "anchor-b1" }, storeB1) as THREE.PointLight;
    sceneA1.add(roaming1);
    sceneB1.add(anchorB1);
    withSceneLightPatterns(sceneA1, (): void => {
      assert.equal(storeA1.activeCount, 1);
      assert.equal(roaming1.decay, 6);
    });
    sceneB1.add(roaming1);
    withSceneLightPatterns(sceneB1, (): void => {
      assert.equal(storeA1.activeCount, 0);
      assert.equal(storeB1.activeCount, 2);
      assert.equal(roaming1.decay, 10);
      assert.ok(roaming1.matrixWorld === storeB1.places[1], "roaming light must alias B slot 1");
    });
    storeA1.dispose();
    assert.equal(storeB1.activeCount, 2);
    assert.equal(roaming1.decay, 10);
    storeB1.dispose();
    assert.equal(storeB1.activeCount, 0);
    assert.equal(roaming1.decay, 2);

    // Order 2: draw destination B before A syncs, dispose B then A.
    const sceneA2: THREE.Scene = new THREE.Scene();
    const sceneB2: THREE.Scene = new THREE.Scene();
    const storeA2: ILightPatternStore = createLightPatternStore();
    const storeB2: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(sceneA2, storeA2);
    attachSceneLightPatterns(sceneB2, storeB2);
    const roaming2: THREE.PointLight = buildLight(declared) as THREE.PointLight;
    sceneA2.add(roaming2);
    withSceneLightPatterns(sceneA2, (): void => {
      assert.equal(roaming2.decay, 6);
    });
    sceneB2.add(roaming2);
    withSceneLightPatterns(sceneB2, (): void => {
      assert.equal(storeA2.activeCount, 0);
      assert.equal(storeB2.activeCount, 1);
      assert.equal(roaming2.decay, 6);
    });
    storeB2.dispose();
    assert.equal(roaming2.decay, 2);
    storeA2.dispose();
    assert.equal(roaming2.decay, 2);

    // Order 3: direct light.dispose() after transfer must release cleanly without recursion.
    const sceneA3: THREE.Scene = new THREE.Scene();
    const sceneB3: THREE.Scene = new THREE.Scene();
    const storeA3: ILightPatternStore = createLightPatternStore();
    const storeB3: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(sceneA3, storeA3);
    attachSceneLightPatterns(sceneB3, storeB3);
    const roaming3: THREE.PointLight = buildLight(declared) as THREE.PointLight;
    sceneA3.add(roaming3);
    withSceneLightPatterns(sceneA3, (): void => {});
    sceneB3.add(roaming3);
    withSceneLightPatterns(sceneB3, (): void => {});
    roaming3.dispose();
    assert.equal(storeA3.activeCount, 0);
    assert.equal(storeB3.activeCount, 0);
    assert.equal(roaming3.decay, 2);
    storeA3.dispose();
    storeB3.dispose();
  });

  test("shares one slot table across model and scene lights, preserves clone parity, and retires with subtree", (): void => {
    const declaredPoint: IAutoMovieLight = {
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
    const declaredSpot: IAutoMovieLight = {
      type: "spot",
      id: "spot-lamp",
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 4,
      range: 8,
      coneAngle: 45,
      transform: {
        translation: { x: 1, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      distribution: { polar: [0, 45], shares: [[1, 0]] },
    };
    const scene: THREE.Scene = new THREE.Scene();
    const store: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(scene, store);
    // Simulate a model light built before scene attachment alongside bound scene lights.
    const modelLight: THREE.PointLight = buildLight(declaredPoint) as THREE.PointLight;
    const sceneLight: THREE.PointLight = buildLight({ ...declaredPoint, id: "scene-lamp" }, store) as THREE.PointLight;
    const spotLight: THREE.SpotLight = buildLight(declaredSpot, store) as THREE.SpotLight;
    scene.add(modelLight, sceneLight, spotLight);

    // Drawing the scene binds model and scene lights into distinct slots of the single store.
    withSceneLightPatterns(scene, (active): void => {
      assert.ok(active === store, "expected scene store to be active");
      assert.equal(store.activeCount, 3);
      const slots: number[] = [modelLight, sceneLight, spotLight].map(
        (light): number => Math.floor(light.decay / 4) - 1,
      );
      assert.equal(new Set(slots).size, 3);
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

    // Cloning actively bound lights and scenes keeps JSON-cloneable declarations,
    // never throws on userData serialization, and restores physical decay before binding.
    const copiedLight: THREE.PointLight = sceneLight.clone();
    const copiedSpot: THREE.SpotLight = spotLight.clone();
    const copiedScene: THREE.Scene = scene.clone();
    assert.ok(copiedLight instanceof THREE.PointLight);
    assert.ok(copiedSpot instanceof THREE.SpotLight);
    assert.ok(copiedScene instanceof THREE.Scene);
    assert.equal(readLightPatternSpec(copiedLight)?.baseDecay, 2);
    assert.equal(readLightPatternSpec(copiedSpot)?.baseDecay, 2);

    const destScene: THREE.Scene = new THREE.Scene();
    const destStore: ILightPatternStore = createLightPatternStore();
    attachSceneLightPatterns(destScene, destStore);
    destScene.add(copiedLight, copiedSpot);
    try {
      withSceneLightPatterns(destScene, (active): void => {
        assert.ok(active === destStore, "expected destination store to be active");
        assert.equal(destStore.activeCount, 2);
        // Physical decay (2) must be restored before encoding slots 0 and 1 (6 and 10).
        assert.equal(copiedLight.decay, 6);
        assert.equal(copiedSpot.decay, 10);
        assert.equal(store.activeCount, 3);
      });
    } finally {
      destStore.dispose();
    }
    assert.equal(copiedLight.decay, 2);
    assert.equal(copiedSpot.decay, 2);

    // Drawing a cloned scene uses an independent scoped store and restores physical decay afterward.
    const clonedLights: (THREE.PointLight | THREE.SpotLight)[] = [];
    copiedScene.traverse((obj: THREE.Object3D): void => {
      if (obj instanceof THREE.PointLight || obj instanceof THREE.SpotLight)
        clonedLights.push(obj);
    });
    assert.equal(clonedLights.length, 3);
    withSceneLightPatterns(copiedScene, (scoped): void => {
      assert.ok(scoped !== undefined && scoped !== store, "cloned scene must use its own scoped store");
      assert.equal(scoped.activeCount, 3);
      for (const light of clonedLights) {
        const slot: number = Math.floor(light.decay / 4) - 1;
        assert.ok(slot >= 0 && slot < 3);
        assert.equal(light.decay % 4, 2);
      }
    });
    for (const light of clonedLights) assert.equal(light.decay, 2);

    // Subtree retirement disposes the original scene store and releases its lights.
    const retire: () => void = createSceneSubtreeRetirement(scene);
    retire();
    assert.equal(store.activeCount, 0);
    assert.equal(modelLight.decay, 2);
    assert.equal(sceneLight.decay, 2);
    assert.equal(spotLight.decay, 2);
    assert.equal(store.texture.image.width, 1);
  });

  test("isolates reentrant bind and throwing texture.dispose listener on first bind", (): void => {
    // 1. Throwing texture.dispose listener on first bind leaves 0 slots occupied.
    const throwingStore: ILightPatternStore = createLightPatternStore();
    try {
      const light: THREE.PointLight = new THREE.PointLight();
      const origMatrix: THREE.Matrix4 = light.matrixWorld;
      const failOnce = (): void => {
        throwingStore.texture.removeEventListener("dispose", failOnce);
        throw new Error("dispose listener failure");
      };
      throwingStore.texture.addEventListener("dispose", failOnce);
      assert.throws(
        (): void => bindLightPattern(throwingStore, light, pattern, Math.PI),
        /dispose listener failure/u,
      );
      assert.equal(throwingStore.activeCount, 0);
      assert.equal(throwingStore.texture.image.width, 1);
      assert.equal(light.decay, 2);
      assert.ok(light.matrixWorld === origMatrix, "throwing dispose must not alias matrixWorld");
    } finally {
      throwingStore.dispose();
    }

    // 2. Reentrant bind during texture.dispose uses exclusive staging and preserves both layers.
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const lightA: THREE.PointLight = new THREE.PointLight();
      const lightB: THREE.PointLight = new THREE.PointLight();
      const patternA: IAutoMovieLightPattern = {
        distribution: { polar: [180], shares: [[0.25]] },
      };
      const patternB: IAutoMovieLightPattern = {
        distribution: { polar: [180], shares: [[0.75]] },
      };
      const reenter = (): void => {
        store.texture.removeEventListener("dispose", reenter);
        bindLightPattern(store, lightB, patternB, Math.PI);
      };
      store.texture.addEventListener("dispose", reenter);
      bindLightPattern(store, lightA, patternA, Math.PI);
      assert.equal(store.activeCount, 2);
      const slotA: number = Math.floor(lightA.decay / 4) - 1;
      const slotB: number = Math.floor(lightB.decay / 4) - 1;
      assert.ok(slotA >= 0 && slotB >= 0 && slotA !== slotB);
      const layerSize: number = LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE * 4;
      const data: Uint16Array = store.texture.image.data as Uint16Array;
      const halfA: number = THREE.DataUtils.toHalfFloat(0.25);
      const halfB: number = THREE.DataUtils.toHalfFloat(0.75);
      assert.equal(data[slotA * layerSize], halfA);
      assert.equal(data[slotB * layerSize], halfB);
    } finally {
      store.dispose();
    }
  });

  test("preserves signed zero across light/scene clones and admits identical overflow recipient on buildScene.clone()", (): void => {
    const negZeroDeclared: IAutoMovieLight = {
      type: "point",
      id: "neg-zero-lamp",
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 4,
      range: 8,
      transform: {
        translation: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      distribution: { polar: [180], shares: [[-0]] },
    };
    const negZeroLight: THREE.PointLight = buildLight(negZeroDeclared) as THREE.PointLight;
    const clonedNegZero: THREE.PointLight = negZeroLight.clone();
    const negZeroScene: THREE.Scene = new THREE.Scene();
    negZeroScene.add(clonedNegZero);
    withSceneLightPatterns(negZeroScene, (scoped): void => {
      assert.ok(scoped !== undefined);
      const data: Uint16Array = scoped.texture.image.data as Uint16Array;
      assert.equal(data[0], 0x8000);
    });

    // Overflow parity: 1 model-mounted patterned light + 8 scene patterned lights (9 total).
    const makeLight = (id: string, x: number): IAutoMovieLight => ({
      type: "point",
      id,
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 4,
      range: 8,
      transform: {
        translation: { x, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      distribution: { polar: [0, 180], shares: [[1, 0]] },
    });
    const base: IAutoMovieSceneDisplay = sceneFixture();
    const design: IAutoMovieSceneDisplay = {
      ...base,
      nodes: base.nodes.slice(0, 1),
      lights: Array.from(
        { length: 8 },
        (_: unknown, i: number): IAutoMovieLight => makeLight(`scene-lamp-${i}`, i),
      ),
    };
    const built = buildScene(design, (): IAutoMovieRenderModelObject => {
      const group: THREE.Group = new THREE.Group();
      const mounted: THREE.Light = buildLight(makeLight("model-lamp", -1));
      group.add(mounted);
      return { object: group, bones: new Map(), parts: new Map() };
    });
    try {
      const findOverflowX = (root: THREE.Object3D): number[] => {
        const xs: number[] = [];
        root.traverse((obj: THREE.Object3D): void => {
          if (readDrawFaults(obj).some(({ code }): boolean => code === "light-pattern"))
            xs.push(obj.position.x);
        });
        return xs;
      };
      const originalOverflow: number[] = findOverflowX(built.scene);
      assert.deepEqual(originalOverflow, [7]);
      const clonedScene: THREE.Scene = built.scene.clone();
      let clonedOverflow: number[] = [];
      withSceneLightPatterns(clonedScene, (): void => {
        clonedOverflow = findOverflowX(clonedScene);
      });
      assert.deepEqual(clonedOverflow, originalOverflow);
    } finally {
      built.lightPatterns?.dispose();
    }
  });

  test("falls back to EMPTY_LIGHT_PATTERN_UNIFORMS if a previously installed store is disposed inside a nested scope", (): void => {
    const storeA: ILightPatternStore = createLightPatternStore();
    const storeB: ILightPatternStore = createLightPatternStore();
    try {
      const declared: IAutoMovieLight = {
        type: "point",
        id: "nested-lamp",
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
      const lightA: THREE.PointLight = buildLight({ ...declared, id: "nested-a" }, storeA) as THREE.PointLight;
      const lightB: THREE.PointLight = buildLight({ ...declared, id: "nested-b" }, storeB) as THREE.PointLight;
      assert.equal(storeA.activeCount, 1);
      assert.equal(storeB.activeCount, 1);
      installLightPatterns(storeA);
      const sceneB: THREE.Scene = new THREE.Scene();
      attachSceneLightPatterns(sceneB, storeB);
      sceneB.add(lightB);
      withSceneLightPatterns(sceneB, (): void => {
        assert.ok(
          THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] === storeB.texture,
          "expected storeB active inside nested scope",
        );
        storeA.dispose();
      });
      assert.equal(lightA.decay, 2);
      assert.ok(
        THREE.ShaderLib.physical.uniforms.automovieLightMaps!.value[0] ===
          EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
        "finally must not reinstall retired storeA texture",
      );
      for (let i: number = 0; i < EMPTY_LIGHT_PATTERN_UNIFORMS.places.length; ++i)
        assert.ok(
          THREE.ShaderLib.physical.uniforms.automovieLightPlaces!.value[i] ===
            EMPTY_LIGHT_PATTERN_UNIFORMS.places[i],
          `finally must reset slot ${i} matrix to fallback after prior store retired`,
        );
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

  test("marks only the updated slot in DataArrayTexture layerUpdates", (): void => {
    const store: ILightPatternStore = createLightPatternStore();
    try {
      const a: THREE.PointLight = new THREE.PointLight();
      const b: THREE.PointLight = new THREE.PointLight();
      bindLightPattern(store, a, pattern, Math.PI);
      const slotA: number = Math.floor(a.decay / 4) - 1;
      assert.deepEqual([...store.texture.layerUpdates], [slotA]);

      store.texture.clearLayerUpdates();
      bindLightPattern(store, b, pattern, Math.PI);
      const slotB: number = Math.floor(b.decay / 4) - 1;
      assert.notEqual(slotB, slotA);
      assert.deepEqual([...store.texture.layerUpdates], [slotB]);
    } finally {
      store.dispose();
    }
  });
});
