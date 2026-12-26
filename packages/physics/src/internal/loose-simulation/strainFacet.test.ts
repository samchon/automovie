import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseStrained } from "./ILooseStrained";
import { createStrained } from "./createStrained";
import { drawFacet } from "./drawFacet";
import { strainFacet } from "./strainFacet";

test("each triangle reads its corner indices once and accumulates both directions in order", (): void => {
  const scratch: Float64Array = new Float64Array(8);
  for (const scale of [1e-9, 1, 1e9]) {
    const places: Float64Array = Float64Array.from(
      [-0, -0, 0, 0.7, 0.4, 1, -2, 3, 1, 0.5, -0.8, -0.5, 0, 0, 0],
      (n) => n * scale,
    );
    const slopes: Float64Array = Float64Array.from(
      [-1, -1, 1, 0, 0, 1, 0.35, 0.7, -1, 0.2, 0.65, -0.9],
      (n) => n / scale,
    );
    for (const corners of [[3, 1, 2], [2, 1, 3], [0, 0, 0], [4, 0, 0]]) {
      for (let cell: number = 0; cell < 2; ++cell) {
        const expected: Float64Array = new Float64Array(8);
        for (let i: number = 0; i < 3; ++i)
          for (let k: number = 0; k < 6; ++k)
            expected[k] += slopes[6 * cell + 2 * i + Math.floor(k / 3)] * places[3 * corners[i] + k % 3];
        let reads: number = 0;
        const counted: ArrayLike<number> = {
          length: 3,
          get 0() { ++reads; return corners[0]; },
          get 1() { ++reads; return corners[1]; },
          get 2() { ++reads; return corners[2]; },
        };
        scratch.fill(Infinity);
        assert.deepEqual(drawFacet(places, slopes, cell, counted, scratch), expected);
        assert.equal(reads, 3);
      }
    }
  }
});

test("single projections and residuals write only the strains and derivatives they read", (): void => {
  const wear: Float64Array = Float64Array.of(0.02, 0.01, -0.05);
  const corners: readonly number[] = [0, 1, 2];
  const scratch: ILooseStrained = createStrained();
  for (const scale of [0.001, 1, 100]) {
    const slopes: Float64Array = Float64Array.of(-1, -1, 1, 0, 0, 1).map((value) => value / scale);
    for (const pose of [
      [0, 0, 0, 1.1, 0.2, 0.1, 0.1, 0.995, 0.2],
      [0, 0, 0, 0, 0, 0, 0, 1, 0],
    ]) {
      const places: Float64Array = Float64Array.from(pose, (value) => scale * value);
      const full: ILooseStrained = strainFacet(places, slopes, wear, 0, corners);
      for (const read of [2, "values", 0, 1, "all"] as const) {
        scratch.moves.fill(Infinity);
        scratch.values.fill(Infinity);
        strainFacet(places, slopes, wear, 0, corners, scratch, read);
        for (let row: number = 0; row < 3; ++row) {
          const one: boolean = typeof read !== "number" || row === read;
          assert.equal(scratch.values[row], one ? full.values[row] : Infinity);
          for (let k: number = 9 * row; k < 9 * row + 9; ++k)
            assert.equal(scratch.moves[k], one && read !== "values" ? full.moves[k] : Infinity);
        }
      }
    }
  }
});
