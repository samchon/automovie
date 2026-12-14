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
