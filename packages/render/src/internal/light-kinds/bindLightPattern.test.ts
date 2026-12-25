import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type { IAutoMovieLightPattern } from "@automovie/interface";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { bindLightPattern } from "./bindLightPattern";
import { installLightPatterns } from "./installLightPatterns";

const pattern: IAutoMovieLightPattern = { distribution: { polar: [0, 180], shares: [[1, 0]] } };

function held(): number {
  return LIGHT_PATTERNS.holders.filter((one): boolean => one !== null).length;
}

describe("bindLightPattern", (): void => {
  test("shares the light's own world matrix with its slot, and takes both back", (): void => {
    const light: THREE.PointLight = new THREE.PointLight();
    bindLightPattern(light, pattern, Math.PI);
    const slot: number = Math.floor(light.decay / 4) - 1;
    assert.equal(light.decay % 4, 2);
    light.position.set(1, 2, 3);
    light.updateMatrixWorld();
    assert.deepEqual(LIGHT_PATTERNS.places[slot]!.elements.slice(12, 15), [1, 2, 3]);
    bindLightPattern(light, {}, Math.PI);
    assert.equal(light.decay, 2);
    assert.notEqual(light.matrixWorld, LIGHT_PATTERNS.places[slot]);
    assert.equal(held(), 0);
  });

  test("writes the map again only for another pattern or reach", (): void => {
    const light: THREE.SpotLight = new THREE.SpotLight();
    const { texture } = LIGHT_PATTERNS;
    bindLightPattern(light, pattern, 1);
    const version: number = texture.version;
    bindLightPattern(light, pattern, 1);
    assert.equal(texture.version, version);
    bindLightPattern(light, pattern, 0.5);
    assert.equal(texture.version, version + 1);
    light.dispose();
    assert.equal(held(), 0);
  });

  test("draws a light that finds no slot plainly and names it", (): void => {
    const lights: THREE.PointLight[] = LIGHT_PATTERNS.places.map((): THREE.PointLight => new THREE.PointLight());
    for (const light of lights) bindLightPattern(light, pattern, Math.PI);
    const last: THREE.PointLight = new THREE.PointLight();
    bindLightPattern(last, pattern, Math.PI);
    assert.equal(last.decay, 2);
    assert.deepEqual(readDrawFaults(last).map(({ code }): string => code), ["light-pattern"]);
    lights[0]!.dispose();
    bindLightPattern(last, pattern, Math.PI);
    assert.ok(last.decay > 4);
    assert.deepEqual(readDrawFaults(last), []);
    for (const light of [...lights.slice(1), last]) light.dispose();
    assert.equal(held(), 0);
  });

  test("reaches every lit program once, with one texture for all materials", (): void => {
    installLightPatterns();
    installLightPatterns();
    const chunk: string = THREE.ShaderChunk.lights_pars_begin;
    assert.equal(chunk.split("vec3 lightPattern(").length, 2);
    assert.equal(chunk.split("light.color *= lightPattern(").length, 3);
    for (const { uniforms } of [THREE.ShaderLib.physical, THREE.ShaderLib.lambert]) {
      const copy = THREE.UniformsUtils.clone(uniforms);
      assert.equal(copy.automovieLightMaps.value.length, 1);
      assert.equal(copy.automovieLightMaps.value[0], LIGHT_PATTERNS.texture);
      assert.equal(copy.automovieLightPlaces.value.length, LIGHT_PATTERNS.places.length);
      for (const [index, place] of LIGHT_PATTERNS.places.entries())
        assert.equal(copy.automovieLightPlaces.value[index], place);
    }
  });
});
