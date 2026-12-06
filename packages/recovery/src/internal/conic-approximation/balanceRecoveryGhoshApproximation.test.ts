import type {
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("balances an exact conic at its compactified weight", (): void => {
    const balanced: readonly [number, number] | undefined = balanceRecoveryGhoshApproximation(
      onConic,
      [0, 1],
      [0.05, 0.95],
      8,
      1e-6,
    );
    assert.ok(balanced !== undefined);
    // Thirty-two bisections of a 0.9-wide bracket.
    assert.ok(Math.abs(balanced[0] - rho) <= 0.9 / 2 ** 31, String(balanced[0]));
    assert.ok(balanced[1] <= 1e-6);
  });

  test("returns absent for an unsampled witness, no exchange or an unbracketed weight", (): void => {
    assert.equal(balanceRecoveryGhoshApproximation(() => undefined, [0, 1], [0.05, 0.95], 8, 1e-6), undefined);
    assert.equal(balanceRecoveryGhoshApproximation(onConic, [0, 1], [0.05, 0.95], 0, 1e-6), undefined);
    assert.equal(balanceRecoveryGhoshApproximation(onConic, [0, 1], [0.05, 0.2], 8, 1e-6), undefined);
  });
});
