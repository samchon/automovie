import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { readFormationClipMatrix } from "./readFormationClipMatrix";
import { sampleFormationClipMatrix } from "./sampleFormationClipMatrix";

function take(motion: string, seed: number): IAutoMovieRenderFormationClipTake {
  const matrices: Float32Array = Float32Array.from({ length: 2 * 3 * 4 * 4 }, (_: unknown, i: number): number => seed + i);
  return { motion, samples: 4, once: false, strideMeters: 1, periodSeconds: 1, matrices, texture: new THREE.DataTexture() };
}

function cycle(): IAutoMovieRenderFormationClip {
  const walk: IAutoMovieRenderFormationClipTake = take("walk", 0);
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

describe("sampleFormationClipMatrix", (): void => {
  test("blends the two neighbouring samples of the wrapped position, closing the last into the first", (): void => {
    const source: IAutoMovieRenderFormationClip = cycle();
    const at = (sample: number, second: number, share: number): THREE.Matrix4 =>
      readFormationClipMatrix({ matrices: source.active.matrices, part: 1, samples: 4, sample, blend: { second, share } });
    assert.ok(sampleFormationClipMatrix(source, 1, 0.375).equals(at(1, 2, 0.5)));
    assert.ok(sampleFormationClipMatrix(source, 1, 2.875).equals(at(3, 0, 0.5)));
    assert.ok(sampleFormationClipMatrix(source, 1, -0.25).equals(at(3, 0, 0)));
  });

  test("runs a take that is played once between its first and last sample and stays there", (): void => {
    const fall: IAutoMovieRenderFormationClipTake = { ...take("fall", 500), once: true };
    const at = (sample: number, second: number, share: number): THREE.Matrix4 =>
      readFormationClipMatrix({ matrices: fall.matrices, part: 1, samples: 4, sample, blend: { second, share } });
    for (const [position, expected] of [[-1, at(0, 1, 0)], [0.5, at(1, 2, 0.5)], [1, at(3, 3, 0)], [7.25, at(3, 3, 0)]] as const)
      assert.ok(sampleFormationClipMatrix(cycle(), 1, position, fall).equals(expected), `${position}`);
  });

  test("reads the given take instead of the active one", (): void => {
    const source: IAutoMovieRenderFormationClip = cycle();
    const run: IAutoMovieRenderFormationClipTake = take("run", 500);
    const expected: THREE.Matrix4 = readFormationClipMatrix({ matrices: run.matrices, part: 0, samples: 4, sample: 0, blend: { second: 1, share: 0 } });
    assert.ok(sampleFormationClipMatrix(source, 0, 0, run).equals(expected));
  });

  test("refuses a part outside the cycle", (): void => {
    for (const part of [-1, 2])
      assert.throws(() => sampleFormationClipMatrix(cycle(), part, 0), new RegExp(`^RangeError: Formation cycle part ${part} is outside 0\\.\\.1\\.$`));
  });

  test("wraps tiny negative looping positions without out-of-bounds reads or row bleed across single and multi-sample takes", (): void => {
    // 2 parts x 3 rows x 3 samples x 4 columns = 72 floats.
    // Encode distinct hand-known affine transforms (scale + translation) on part 0 and part 1
    // so any row bleed or beyond-buffer read corrupts the transformed point immediately.
    const buildMatrices = (samples: number): Float32Array => {
      const data: Float32Array = new Float32Array(2 * 3 * samples * 4);
      const setAffine = (
        part: number,
        sample: number,
        sx: number,
        sy: number,
        sz: number,
        tx: number,
        ty: number,
        tz: number,
      ): void => {
        const rows: readonly (readonly [number, number, number, number])[] = [
          [sx, 0, 0, tx],
          [0, sy, 0, ty],
          [0, 0, sz, tz],
        ];
        for (let r: number = 0; r < 3; ++r) {
          const base: number = (part * 3 + r) * samples * 4 + sample * 4;
          data[base] = rows[r]![0];
          data[base + 1] = rows[r]![1];
          data[base + 2] = rows[r]![2];
          data[base + 3] = rows[r]![3];
        }
      };
      for (let s: number = 0; s < samples; ++s) {
        setAffine(0, s, 1, 1, 1, 100 + s * 10, 200 + s * 10, 300 + s * 10);
        setAffine(1, s, 2 + s, 3 + s, 4 + s, 10 + s * 5, 20 + s * 7, 30 + s * 11);
      }
      return data;
    };

    const probe: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
    const expectedPoint = (s0: number, s1: number, share: number): readonly [number, number, number] => {
      const p0: readonly [number, number, number] = [
        (2 + s0) * 1 + (10 + s0 * 5),
        (3 + s0) * 2 + (20 + s0 * 7),
        (4 + s0) * 3 + (30 + s0 * 11),
      ];
      const p1: readonly [number, number, number] = [
        (2 + s1) * 1 + (10 + s1 * 5),
        (3 + s1) * 2 + (20 + s1 * 7),
        (4 + s1) * 3 + (30 + s1 * 11),
      ];
      return [
        p0[0] * (1 - share) + p1[0] * share,
        p0[1] * (1 - share) + p1[1] * share,
        p0[2] * (1 - share) + p1[2] * share,
      ];
    };

    const multiLoop: IAutoMovieRenderFormationClipTake = {
      motion: "walk",
      samples: 3,
      once: false,
      strideMeters: 1,
      periodSeconds: 1,
      matrices: buildMatrices(3),
      texture: new THREE.DataTexture(),
    };
    const multiOnce: IAutoMovieRenderFormationClipTake = { ...multiLoop, once: true };
    const singleLoop: IAutoMovieRenderFormationClipTake = {
      motion: "idle",
      samples: 1,
      once: false,
      strideMeters: 1,
      periodSeconds: 1,
      matrices: buildMatrices(1),
      texture: new THREE.DataTexture(),
    };
    const singleOnce: IAutoMovieRenderFormationClipTake = { ...singleLoop, once: true };
    const src: IAutoMovieRenderFormationClip = {
      ...cycle(),
      active: multiLoop,
      fallback: multiLoop,
      takes: new Map([["walk", multiLoop]]),
    };

    // Counterexample: -Number.EPSILON / 4 rounds `position - Math.floor(position)` to 1.
    // Must stay finite, match sample 0 on last part (part = 1), and never leak past Float32Array.
    for (const pos of [
      -Number.EPSILON / 4,
      -Number.EPSILON / 2,
      -0,
      0,
      Number.EPSILON / 4,
      -3,
      -1,
      1,
      5,
      5 - Number.EPSILON / 4,
    ]) {
      const mLoop: THREE.Matrix4 = sampleFormationClipMatrix(src, 1, pos, multiLoop);
      assert.ok(mLoop.elements.every((v: number): boolean => v > -Infinity && v < Infinity), `loop finite at ${pos}`);
      const gotLoop: THREE.Vector3 = probe.clone().applyMatrix4(mLoop);
      const wantLoop: readonly [number, number, number] = expectedPoint(0, 1, 0);
      assert.ok(Math.abs(gotLoop.x - wantLoop[0]) < 1e-5, `loop x at ${pos}: ${gotLoop.x}`);
      assert.ok(Math.abs(gotLoop.y - wantLoop[1]) < 1e-5, `loop y at ${pos}: ${gotLoop.y}`);
      assert.ok(Math.abs(gotLoop.z - wantLoop[2]) < 1e-5, `loop z at ${pos}: ${gotLoop.z}`);
    }

    // Just before 0 by 1e-6 blends near end of sample 2 into sample 0; just after 0 blends sample 0 into sample 1.
    const justBefore: THREE.Vector3 = probe
      .clone()
      .applyMatrix4(sampleFormationClipMatrix(src, 1, -1e-6, multiLoop));
    const wantBefore: readonly [number, number, number] = expectedPoint(2, 0, 1 - 3e-6);
    assert.ok(Math.abs(justBefore.x - wantBefore[0]) < 1e-4);
    assert.ok(Math.abs(justBefore.y - wantBefore[1]) < 1e-4);
    assert.ok(Math.abs(justBefore.z - wantBefore[2]) < 1e-4);

    const justAfter: THREE.Vector3 = probe
      .clone()
      .applyMatrix4(sampleFormationClipMatrix(src, 1, 1e-6, multiLoop));
    const wantAfter: readonly [number, number, number] = expectedPoint(0, 1, 3e-6);
    assert.ok(Math.abs(justAfter.x - wantAfter[0]) < 1e-4);
    assert.ok(Math.abs(justAfter.y - wantAfter[1]) < 1e-4);
    assert.ok(Math.abs(justAfter.z - wantAfter[2]) < 1e-4);

    // Integer shift invariance: 5 + 0.5 equals 0.5 (midpoint of sample 1 and sample 2).
    const shifted: THREE.Vector3 = probe
      .clone()
      .applyMatrix4(sampleFormationClipMatrix(src, 1, 5.5, multiLoop));
    const wantMid: readonly [number, number, number] = expectedPoint(1, 2, 0.5);
    assert.ok(Math.abs(shifted.x - wantMid[0]) < 1e-5);
    assert.ok(Math.abs(shifted.y - wantMid[1]) < 1e-5);
    assert.ok(Math.abs(shifted.z - wantMid[2]) < 1e-5);

    // Once mode clamps negative positions to sample 0 and >= 1 to last sample (2).
    const onceNeg: THREE.Vector3 = probe
      .clone()
      .applyMatrix4(sampleFormationClipMatrix(src, 1, -Number.EPSILON / 4, multiOnce));
    const want0: readonly [number, number, number] = expectedPoint(0, 0, 0);
    assert.ok(Math.abs(onceNeg.x - want0[0]) < 1e-5);
    const onceEnd: THREE.Vector3 = probe
      .clone()
      .applyMatrix4(sampleFormationClipMatrix(src, 1, 1.5, multiOnce));
    const want2: readonly [number, number, number] = expectedPoint(2, 2, 0);
    assert.ok(Math.abs(onceEnd.x - want2[0]) < 1e-5);

    // Single-sample take (samples === 1) in both loop and once modes across negative and positive shifts.
    for (const singleTake of [singleLoop, singleOnce]) {
      for (const pos of [-Number.EPSILON / 4, -1, 0, 0.5, 1, 3.25]) {
        const m: THREE.Matrix4 = sampleFormationClipMatrix(src, 1, pos, singleTake);
        assert.ok(m.elements.every((v: number): boolean => v > -Infinity && v < Infinity));
        const got: THREE.Vector3 = probe.clone().applyMatrix4(m);
        assert.ok(Math.abs(got.x - want0[0]) < 1e-5);
        assert.ok(Math.abs(got.y - want0[1]) < 1e-5);
        assert.ok(Math.abs(got.z - want0[2]) < 1e-5);
      }
    }
  });
});
