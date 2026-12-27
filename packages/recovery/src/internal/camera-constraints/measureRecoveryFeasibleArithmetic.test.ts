import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSimplexAtom,
  IAutoMovieSimplexMinimum,
} from "@automovie/interface";
import type { IAutoMovieRecoveryFeasibleArithmetic } from "../contracts";

import { measureRecoveryFeasibleArithmetic } from "./measureRecoveryFeasibleArithmetic";

describe("measureRecoveryFeasibleArithmetic", (): void => {
  // The one-dimensional simplex dual: -x ≤ 0 is the objective and x ≤ 1 the
  // constraint. The weights (3/4, 1/4) give the aggregate -1/2, so the row
  // prices are 0 + 1/2 and 1 - 1/2, both 1/2.
  const rows: IAutoMovieSimplexAtom[] = [
    { indices: [0], values: [-1], offset: 0 },
    { indices: [0], values: [1], offset: 1 },
  ];
  function solution(change: Partial<IAutoMovieSimplexMinimum> = {}): IAutoMovieSimplexMinimum {
    return {
      weights: [0.75, 0.25],
      aggregate: [-0.5],
      objective: 0.5,
      minimumPrice: 0.5,
      gap: 0,
      gapMassAllowance: 0,
      simplexResidual: 0,
      converged: true,
      termination: "gap",
      iterations: 1,
      work: 1,
      ...change,
    };
  }

  test("reports positive outward bounds even for exact arithmetic", (): void => {
    const bounds: IAutoMovieRecoveryFeasibleArithmetic = measureRecoveryFeasibleArithmetic(rows, solution());
    // Directed rounding and the underflow allowance keep every bound above zero
    // and far below the operands' own scale.
    for (const [name, value] of Object.entries(bounds))
      assert.ok(value > 0 && value < 1e-12, `${name}: ${value}`);
  });

  test("covers a stored minimum price that differs from the recomputed prices", (): void => {
    const offset: IAutoMovieRecoveryFeasibleArithmetic = measureRecoveryFeasibleArithmetic(rows, solution({ minimumPrice: 0.75 }));
    assert.ok(offset.minimumPrice >= 0.25, `${offset.minimumPrice}`);
    assert.ok(offset.gap >= offset.minimumPrice, "the gap bound includes the price bound");
  });

  test("grows with the coefficient scale, the stored gap and its mass allowance", (): void => {
    const base: IAutoMovieRecoveryFeasibleArithmetic = measureRecoveryFeasibleArithmetic(rows, solution());
    const scaled: IAutoMovieRecoveryFeasibleArithmetic = measureRecoveryFeasibleArithmetic(
      rows.map((row: IAutoMovieSimplexAtom): IAutoMovieSimplexAtom => ({ ...row, values: row.values.map((value: number): number => 1024 * value) })),
      solution({ aggregate: [-512] }),
    );
    assert.ok(scaled.aggregate > base.aggregate, "aggregate formation");
    assert.ok(measureRecoveryFeasibleArithmetic(rows, solution({ gap: 1 })).gap > base.gap, "stored gap");
    assert.ok(measureRecoveryFeasibleArithmetic(rows, solution({ gapMassAllowance: 1e-9 })).gap >= base.gap + 1e-9, "mass allowance");
  });

  test("refuses a simplex without positive mass", (): void => {
    assert.throws(() => measureRecoveryFeasibleArithmetic(rows, solution({ weights: [0, 0] })), /positive exact simplex mass/u);
  });
});
