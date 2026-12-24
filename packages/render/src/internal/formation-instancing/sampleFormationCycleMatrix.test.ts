import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { readFormationCycleMatrix } from "./readFormationCycleMatrix";
import { sampleFormationCycleMatrix } from "./sampleFormationCycleMatrix";

function take(motion: string, seed: number): IAutoMovieRenderFormationCycleTake {
  const matrices: Float32Array = Float32Array.from({ length: 2 * 3 * 4 * 4 }, (_: unknown, i: number): number => seed + i);
  return { motion, samples: 4, once: false, strideMeters: 1, periodSeconds: 1, matrices, texture: new THREE.DataTexture() };
}

function cycle(): IAutoMovieRenderFormationCycle {
  const walk: IAutoMovieRenderFormationCycleTake = take("walk", 0);
  return {
    names: ["hips", "spine"],
    takes: new Map([["walk", walk]]),
    fallback: walk,
    active: walk,
    uniforms: {
      automovieCycleTexture: { value: walk.texture },
      automovieCycleSamples: { value: 4 }, automovieCycleOnce: { value: 0 },
      automovieCycleRows: { value: 6 },
      automovieCycleAdvance: { value: 0 },
      automovieCycleTurn: { value: 0 },
    },
  };
}

describe("sampleFormationCycleMatrix", (): void => {
  test("blends the two neighbouring samples of the wrapped position, closing the last into the first", (): void => {
    const source: IAutoMovieRenderFormationCycle = cycle();
    const at = (sample: number, second: number, share: number): THREE.Matrix4 =>
      readFormationCycleMatrix({ matrices: source.active.matrices, part: 1, samples: 4, sample, blend: { second, share } });
    assert.ok(sampleFormationCycleMatrix(source, 1, 0.375).equals(at(1, 2, 0.5)));
    assert.ok(sampleFormationCycleMatrix(source, 1, 2.875).equals(at(3, 0, 0.5)));
    assert.ok(sampleFormationCycleMatrix(source, 1, -0.25).equals(at(3, 0, 0)));
  });

  test("runs a take that is played once between its first and last sample and stays there", (): void => {
    const fall: IAutoMovieRenderFormationCycleTake = { ...take("fall", 500), once: true };
    const at = (sample: number, second: number, share: number): THREE.Matrix4 =>
      readFormationCycleMatrix({ matrices: fall.matrices, part: 1, samples: 4, sample, blend: { second, share } });
    for (const [position, expected] of [[-1, at(0, 1, 0)], [0.5, at(1, 2, 0.5)], [1, at(3, 3, 0)], [7.25, at(3, 3, 0)]] as const)
      assert.ok(sampleFormationCycleMatrix(cycle(), 1, position, fall).equals(expected), `${position}`);
  });

  test("reads the given take instead of the active one", (): void => {
    const source: IAutoMovieRenderFormationCycle = cycle();
    const run: IAutoMovieRenderFormationCycleTake = take("run", 500);
    const expected: THREE.Matrix4 = readFormationCycleMatrix({ matrices: run.matrices, part: 0, samples: 4, sample: 0, blend: { second: 1, share: 0 } });
    assert.ok(sampleFormationCycleMatrix(source, 0, 0, run).equals(expected));
  });

  test("refuses a part outside the cycle", (): void => {
    for (const part of [-1, 2])
      assert.throws(() => sampleFormationCycleMatrix(cycle(), part, 0), new RegExp(`^RangeError: Formation cycle part ${part} is outside 0\\.\\.1\\.$`));
  });
});
