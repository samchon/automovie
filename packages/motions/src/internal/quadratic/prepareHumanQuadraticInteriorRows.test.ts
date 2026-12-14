import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { prepareHumanQuadraticInteriorRows } from "./prepareHumanQuadraticInteriorRows";

test("shares one upper triangle across four rows and skips each inactive contribution independently", () => {
  // All row and column infinity norms are one, so equilibration is neutral.
  const s: IHumanQuadraticBandScaled = humanQuadraticPreparationScaled({
    n: 2,
    band: 1,
    p: [Float64Array.of(1, 0), Float64Array.of(1)],
    q: Float64Array.of(0, 0),
    rows: [
      { index: [0, 1], coef: [1, 1], l: -1, u: 1 },
      { index: [0, 1], coef: [-1, 1], l: -1, u: 1 },
      { index: [0, 1], coef: [1, -1], l: -1, u: 1 },
      { index: [0, 1], coef: [-1, -1], l: -1, u: 1 },
    ],
  }).scaled;
  let reads: number = 0;
  s.cols = new Proxy(s.cols, {
    get(target: Int32Array, key: string | symbol): unknown {
      ++reads;
      return Reflect.get(target, key);
    },
  });
  const add: ReturnType<typeof prepareHumanQuadraticInteriorRows> =
    prepareHumanQuadraticInteriorRows(s, Int32Array.of(0, 1, 2, 3));
  // Each signed direction contributes its stiffness to both diagonals.
  // The two opposite signs subtract on the off-diagonal. Reducing either
  // direction's stiffness therefore changes its eigenvalue alone.
  for (const [omitted, diagonal, cross] of [
    [-1, 10, 0],
    [0, 9, -1],
    [1, 8, 2],
    [2, 7, 3],
    [3, 6, -4],
  ] as const) {
    const stiff: Float64Array = Float64Array.of(1, 0, 0, 2, 1, 2, 4, 0);
    if (omitted >= 0) stiff.fill(0, 2 * omitted, 2 * omitted + 2);
    const band: Float64Array[] = [Float64Array.of(1, 0), Float64Array.of(1)];
    reads = 0;
    add(band, stiff);
    if (omitted === -1)
      assert.ok(reads <= 5, "two row indices and three upper-band entries");
    // Integer products and sums in this range are exact in binary64.
    assert.ok(nclose(band[0]![0]!, 1 + diagonal, Number.EPSILON));
    assert.ok(nclose(band[1]![0]!, 1 + diagonal, Number.EPSILON));
    assert.ok(nclose(band[0]![1]!, cross, Number.EPSILON));
  }
});

test("shares upper-triangle traversal across 2-row and 3-row equal-sparsity blocks with exact scalar parity", () => {
  const s: IHumanQuadraticBandScaled = humanQuadraticPreparationScaled({
    n: 4,
    band: 3,
    p: [
      Float64Array.of(1, 0, 0, 0),
      Float64Array.of(1, 0, 0),
      Float64Array.of(1, 0),
      Float64Array.of(1),
    ],
    q: Float64Array.of(0, 0, 0, 0),
    rows: [
      // 3-row XYZ-style shared sparsity block on columns [0, 2, 3].
      { index: [0, 2, 3], coef: [1, -0.5, 0.25], l: -1, u: 1 },
      { index: [0, 2, 3], coef: [-0.5, 1, 0.5], l: -1, u: 1 },
      { index: [0, 2, 3], coef: [0.25, 0.5, 1], l: -1, u: 1 },
      // Singleton separator on column [1].
      { index: [1], coef: [1], l: -1, u: 1 },
      // 2-row shared sparsity block on columns [1, 3].
      { index: [1, 3], coef: [1, -0.5], l: -1, u: 1 },
      { index: [1, 3], coef: [0.5, 1], l: -1, u: 1 },
    ],
  }).scaled;
  const add = prepareHumanQuadraticInteriorRows(
    s,
    Int32Array.of(0, 1, 2, 3, 4, 5),
  );
  // Test all-active and partial-zero stiffness combinations.
  for (const stiff of [
    Float64Array.of(2, 1, 0, 3, 4, 0, 5, 0, 2, 1, 0, 4),
    Float64Array.of(2, 1, 0, 0, 4, 0, 5, 0, 2, 1, 0, 0),
    Float64Array.of(0, 0, 1, 2, 0, 3, 0, 0, 0, 0, 1, 2),
  ]) {
    const got: Float64Array[] = [
      new Float64Array(4),
      new Float64Array(3),
      new Float64Array(2),
      new Float64Array(1),
    ];
    add(got, stiff);
    const expected: Float64Array[] = [
      new Float64Array(4),
      new Float64Array(3),
      new Float64Array(2),
      new Float64Array(1),
    ];
    for (let r: number = 0; r < s.m; ++r) {
      const w: number = stiff[2 * r]! + stiff[2 * r + 1]!;
      if (!(w > 0)) continue;
      for (let a: number = s.start[r]!; a < s.start[r + 1]!; ++a) {
        const col: number = s.cols[a]!;
        for (let b: number = a; b < s.start[r + 1]!; ++b)
          expected[col]![s.cols[b]! - col]! += w * s.vals[a]! * s.vals[b]!;
      }
    }
    for (let i: number = 0; i < 4; ++i)
      for (let j: number = 0; j < expected[i]!.length; ++j)
        assert.ok(
          nclose(got[i]![j]!, expected[i]![j]!, 1e-13),
          `cell [${i}][${j}]: ${got[i]![j]} vs ${expected[i]![j]}`,
        );
  }
});
