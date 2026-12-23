import assert from "node:assert/strict";
import { test } from "vitest";

import { solveRecoveryMapDesign } from "../camera-sparse-fit/solveRecoveryMapDesign";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import type { IRecoveryPhotoStep } from "./IRecoveryPhotoStep";
import { factorRecoveryPhotoStep } from "./factorRecoveryPhotoStep";

test("solves the same correlated system for distinct damping levels, before and after QR", (): void => {
  // A = [[3, 1], [4, 0]], b = [2, 1]. The damped stationarity
  // equations are [[25(1+λ),3],[3,1+λ]] d = [10,2]. Extra zero rows
  // contribute only an orthogonal residual and trigger QR reduction.
  for (const extra of [0, 3]) {
    const rows: number[][] = [[3, 1], [4, 0]];
    const right: number[] = [2, 1];
    for (let i: number = 0; i < extra; i++) {
      rows.push([0, 0]);
      right.push(7);
    }
    const fit: IRecoveryPhotoStep = factorRecoveryPhotoStep({ rows, right }, 0.1, recoveryStereoChart.budget);
    assert.ok(Math.abs(fit.gradient - 2) < 8 * Number.EPSILON);
    // (A^T A)^-1 = [[1, -3], [-3, 25]] / 16. The normalized columns have the cosine 3 / 5.
    assert.ok(Math.abs(fit.unitDeviations[0]! - 1 / 4) < 1e-14 && Math.abs(fit.unitDeviations[1]! - 5 / 4) < 1e-14);
    assert.ok(Math.abs(fit.designRatio - 1 / 2) < 1e-14);
    for (const damping of [1e-16, 1e-4, 1, 1e8, 1e30]) {
      const t: number = 1 + damping;
      const determinant: number = 25 * t * t - 9;
      const expected: number[] = [(10 * t - 6) / determinant, (50 * t - 30) / determinant];
      const solution: number[] = fit.solve(damping);
      for (const [i, value] of expected.entries())
        // The normalized design has condition number two.
        assert.ok(Math.abs(solution[i]! / value - 1) < 128 * Number.EPSILON);
    }
  }
});

test("agrees with independently augmented rows over different physical column scales", (): void => {
  const right: number[] = [2, -1, 1, 4, 0, -2, 1];
  for (const scale of [1e-6, 1, 1e6]) {
    const rows: number[][] = right.map((_, i: number): number[] => [scale * Math.sin(i), Math.cos(i), 1]);
    const fit: IRecoveryPhotoStep = factorRecoveryPhotoStep({ rows, right }, 0.1, recoveryStereoChart.budget);
    for (const damping of [1e-12, 0.5, 100]) {
      const reference: number[] = solveRecoveryMapDesign(rows, right, 0.1, damping, recoveryStereoChart.budget).step;
      const result: number[] = fit.solve(damping);
      for (const row of rows) {
        const difference: number = row.reduce(
          (sum: number, x: number, i: number): number => sum + x * (reference[i]! - result[i]!), 0,
        );
        // Two Jacobi decompositions with 1e-12 orthogonality tolerance
        // and a condition bound of ten. Check error in observation units.
        assert.ok(Math.abs(difference) < 2 * 1e-12 * 10 * Math.hypot(...right));
      }
    }
  }
});
