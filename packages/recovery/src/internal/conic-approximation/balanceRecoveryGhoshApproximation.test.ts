import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
} from "../contracts";

import { AutoMovieRecoveryConicApproximation } from "../../index";
import { balanceRecoveryGhoshApproximation } from "./balanceRecoveryGhoshApproximation";

describe("balanceRecoveryGhoshApproximation", (): void => {
  // A quarter circle's rational weight √½ compactifies to ρ = w / (1 + w).
  const weight: number = Math.SQRT1_2;
  const rho: number = weight / (1 + weight);

  /**
   * The barycentric point of the weighted conic at `u`, with the conic's
   * gradient at `rho` as its normal. Every witness lies on the conic.
   */
  const onConic: IAutoMovieGhoshConicApproximationBalance.Sample = (
    u: number,
  ): IAutoMovieGhoshConicApproximationDisplacement.ICoordinate => {
    const b: readonly [number, number, number] = [(1 - u) ** 2, 2 * weight * u * (1 - u), u * u];
    const sum: number = b[0] + b[1] + b[2];
    const l: [number, number, number] = [b[0] / sum, b[1] / sum, b[2] / sum];
    return {
      value: l,
      normal: [-4 * rho * rho * l[2], 2 * (1 - rho) ** 2 * l[1], -4 * rho * rho * l[0]],
    };
  };

  test("refuses a reversed interval before sampling and preserves an oriented conic", (): void => {
    let calls = 0;
    const reversed = AutoMovieRecoveryConicApproximation.balanceGhoshApproximation(
      (t) => { calls++; return onConic(t); },
      { start: 1, end: 0 }, { lower: 0.05, upper: 0.95 }, 8, 1e-6,
    );
    assert.equal(reversed, undefined);
    assert.equal(calls, 0);
    for (const sign of [-1, 1]) {
      const value = AutoMovieRecoveryConicApproximation.balanceGhoshApproximation(
        (t) => {
          const point = onConic((t - 3) / 2)!;
          return { value: point.value, normal: point.normal.map((n) => sign * n) };
        },
        { start: 3, end: 5 }, { lower: 0.05, upper: 0.95 }, 8, 1e-6,
      );
      assert.ok(value !== undefined);
      assert.ok(Math.abs(value.rho - rho) <= 0.9 / 2147483648);
      assert.ok(value.maximumSampleErrorMm <= 1e-6);
    }
  });

  test("balances an exact conic at its compactified weight", (): void => {
    const balanced: IAutoMovieGhoshConicApproximationBalance.IValue | undefined = balanceRecoveryGhoshApproximation(
      onConic,
      { start: 0, end: 1 },
      { lower: 0.05, upper: 0.95 },
      8,
      1e-6,
    );
    assert.ok(balanced !== undefined);
    // Thirty-two bisections of a 0.9-wide bracket.
    assert.ok(Math.abs(balanced.rho - rho) <= 0.9 / 2 ** 31, String(balanced.rho));
    assert.ok(balanced.maximumSampleErrorMm <= 1e-6);
  });

  test("returns absent for an unsampled witness, no exchange or an unbracketed weight", (): void => {
    assert.equal(balanceRecoveryGhoshApproximation(() => undefined, { start: 0, end: 1 }, { lower: 0.05, upper: 0.95 }, 8, 1e-6), undefined);
    assert.equal(balanceRecoveryGhoshApproximation(onConic, { start: 0, end: 1 }, { lower: 0.05, upper: 0.95 }, 0, 1e-6), undefined);
    assert.equal(balanceRecoveryGhoshApproximation(onConic, { start: 0, end: 1 }, { lower: 0.05, upper: 0.2 }, 8, 1e-6), undefined);
  });

  test("refines non-conic displacement peaks with Brent search in far fewer sample queries than golden section", (): void => {
    // Perturb the quarter-circle conic by a smooth sinusoidal ripple with two interior lobes
    // so Remez peak refinement must locate both interior extrema.
    let calls: number = 0;
    const perturbed: IAutoMovieGhoshConicApproximationBalance.Sample = (
      u: number,
    ): IAutoMovieGhoshConicApproximationDisplacement.ICoordinate => {
      ++calls;
      const base = onConic(u)!;
      const ripple: number = 0.02 * Math.sin(2 * Math.PI * u) * u * (1 - u);
      const l0: number = base.value[0] - ripple / 2;
      const l1: number = base.value[1] + ripple;
      const l2: number = base.value[2] - ripple / 2;
      return {
        value: [l0, l1, l2],
        normal: base.normal,
      };
    };
    const balanced = balanceRecoveryGhoshApproximation(
      perturbed,
      { start: 0, end: 1 },
      { lower: 0.05, upper: 0.95 },
      8,
      1e-9,
    );
    assert.ok(balanced !== undefined);
    assert.ok(balanced.rho > 0.05 && balanced.rho < 0.95, `rho=${balanced.rho}`);
    assert.ok(balanced.maximumSampleErrorMm > 0, `maxErr=${balanced.maximumSampleErrorMm}`);
    // 31 initial witnesses + 2 interior peaks refined across exchanges.
    // Pure 38-iteration golden section needed ~31 + 2 * 40 = 111+ sample calls;
    // Brent's parabolic-golden search finishes within 85 sample calls.
    assert.ok(calls < 85, `expected < 85 sample calls with Brent peak refinement, got ${calls}`);
  });
});
