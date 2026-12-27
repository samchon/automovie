import type { IAutoMovieLight, IAutoMovieShotLightingInput } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { applySceneLightMotion } from "./applySceneLightMotion";

describe("applySceneLightMotion", (): void => {
  function point(id: string, intensity: number): IAutoMovieLight {
    return {
      id,
      type: "point",
      transform: {
        translation: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
      intensity,
      range: 12,
    };
  }

  /** What the film answers for a second: the candle dimmed to 4, the lamp as it was staged. */
  const value: IAutoMovieLight[] = [point("candle", 4), point("lamp", 7)];

  test("writes every staged light over what an earlier frame left on it", (): void => {
    const candle: THREE.PointLight = new THREE.PointLight();
    const lamp: THREE.PointLight = new THREE.PointLight();
    lamp.intensity = 99;
    const targets = new Map<string, THREE.Light>([
      ["candle", candle],
      ["lamp", lamp],
    ]);
    applySceneLightMotion({ success: true, value }, (id) => targets.get(id));
    assert.deepEqual([candle.intensity, lamp.intensity, lamp.distance], [4, 7, 12]);
    assert.deepEqual(lamp.position.toArray(), [1, 2, 3]);
    assert.deepEqual(lamp.color.toArray(), [0.25, 0.5, 0.75]);
  });

  test("asks for the lights in staging order and skips the ones the host lacks", (): void => {
    const asked: string[] = [];
    const lamp: THREE.PointLight = new THREE.PointLight();
    applySceneLightMotion({ success: true, value }, (id) => {
      asked.push(id);
      return id === "lamp" ? lamp : undefined;
    });
    assert.deepEqual(asked, ["candle", "lamp"]);
    assert.equal(lamp.intensity, 7);
  });

  test("applies the lights of an answer with an error, and passes the error on", (): void => {
    const lamp: THREE.PointLight = new THREE.PointLight();
    const partial: IAutoMovieShotLightingInput.IResult = {
      success: false,
      value,
      errors: [{
        domain: "constraint", kind: "missing", severity: "error", path: "clips[0]", value: "absent",
        expected: "a staged light", reason: "No light is named so.", fix: "Name a staged light.",
      }],
    };
    assert.equal(applySceneLightMotion(partial, (id) => (id === "lamp" ? lamp : undefined)), partial);
    assert.equal(lamp.intensity, 7);
  });
});
