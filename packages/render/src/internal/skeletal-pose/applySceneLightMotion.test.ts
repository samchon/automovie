import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import { describe, onTestFinished, test } from "vitest";
import type { IAutoMovieClip, IAutoMovieLight } from "@automovie/interface";
import * as THREE from "three";

import { applySceneLightMotion } from "./applySceneLightMotion";

describe("applySceneLightMotion", (): void => {
  function lighting(seconds: number, clips: readonly IAutoMovieClip[]): ReturnType<AutoMovieCompiler["film"]["lighting"]> {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    return compiler.film.lighting({ lights: [point("candle", 6), point("lamp", 7)], clips, seconds });
  }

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

  /** The candle's intensity falls linearly from 6 to 2 over two seconds. */
  const dimming: IAutoMovieClip = {
    id: "dim",
    name: null,
    duration: 2,
    loop: "none",
    tracks: [
      {
        channel: { kind: "pointer", pointer: "/lights/candle/intensity", valueType: "scalar" },
        interpolation: "linear",
        times: [0, 2],
        values: [6, 2],
      },
    ],
  };

  test("writes every staged light, clip-driven or not, at the sampled second", (): void => {
    const candle: THREE.PointLight = new THREE.PointLight();
    const lamp: THREE.PointLight = new THREE.PointLight();
    // An earlier frame's value must not survive on an unaddressed light.
    lamp.intensity = 99;
    const targets = new Map<string, THREE.Light>([
      ["candle", candle],
      ["lamp", lamp],
    ]);
    const applied: ReturnType<typeof applySceneLightMotion> = applySceneLightMotion(lighting(1, [dimming]), (id) => targets.get(id));
    assert(applied.success);
    assert.equal(candle.intensity, 4);
    assert.equal(lamp.intensity, 7);
    assert.deepEqual([...lamp.position.toArray(), lamp.distance], [1, 2, 3, 12]);
    assert.deepEqual(lamp.color.toArray(), [0.25, 0.5, 0.75]);
  });

  test("resolves lights by id in staging order and skips the ones the host lacks", (): void => {
    const asked: string[] = [];
    const lamp: THREE.PointLight = new THREE.PointLight();
    const applied: ReturnType<typeof applySceneLightMotion> = applySceneLightMotion(lighting(2, [dimming]), (id) => {
      asked.push(id);
      return id === "lamp" ? lamp : undefined;
    });
    assert(applied.success);
    assert.deepEqual(asked, ["candle", "lamp"]);
    assert.equal(lamp.intensity, 7);
  });

  test("applies the valid light and reports a track addressing an absent light", (): void => {
    const candle: THREE.PointLight = new THREE.PointLight();
    const lamp: THREE.PointLight = new THREE.PointLight();
    const absent: IAutoMovieClip = {
      ...dimming,
      id: "absent-dim",
      tracks: [{ ...dimming.tracks[0]!, channel: { kind: "pointer", pointer: "/lights/absent/intensity", valueType: "scalar" } }],
    };
    const result: ReturnType<typeof lighting> = lighting(1, [dimming, absent]);
    const applied: ReturnType<typeof applySceneLightMotion> = applySceneLightMotion(
      result,
      (id: string): THREE.PointLight | undefined => id === "candle" ? candle : id === "lamp" ? lamp : undefined,
    );
    assert.equal(applied, result);
    assert.equal(applied.success, false);
    assert.equal(applied.errors[0]?.domain, "constraint");
    assert.equal(candle.intensity, 4);
    assert.equal(lamp.intensity, 7);
  });
});
