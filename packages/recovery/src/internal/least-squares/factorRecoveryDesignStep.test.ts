import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";
import { factorRecoveryDesignStep } from "./factorRecoveryDesignStep";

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
    const fit: IRecoveryDesignStep = factorRecoveryDesignStep({ rows, right }, 0.1, recoveryStereoChart.budget);
    assert.ok(Math.abs(fit.gradient - 2) < 8 * Number.EPSILON);
    // (A^T A)^-1 = [[1, -3], [-3, 25]] / 16. The normalized columns have the cosine 3 / 5.
    const covariance: number[][] = fit.covariance();
    assert.deepEqual(fit.variances(0), []);
    assert.deepEqual(fit.variances(1), [covariance[0]![0]]);
    assert.deepEqual(fit.variances(2), [covariance[0]![0], covariance[1]![1]]);
    for (const [a, row] of [[1, -3], [-3, 25]].entries())
      for (const [b, value] of row.entries())
        assert.ok(Math.abs(covariance[a]![b]! - value / 16) < 1e-14);
    assert.ok(Math.abs(fit.designRatio - 1 / 2) < 1e-14);
    for (const damping of [1e-16, 1e-4, 1, 1e8, 1e30]) {
      const t: number = 1 + damping;
      const determinant: number = 25 * t * t - 9;
      const expected: number[] = [(10 * t - 6) / determinant, (50 * t - 30) / determinant];
      const solution: IRecoveryLeastSquaresStep<number[]> = fit.solve(damping);
      for (const [i, value] of expected.entries())
        // The normalized design has condition number two.
        assert.ok(Math.abs(solution.step[i]! / value - 1) < 128 * Number.EPSILON);
      // The columns have the lengths 5 and 1. The rows predict the decrease.
      const [x, y]: number[] = expected;
      const length: number = Math.hypot(5 * x!, y!);
      const first: number = 3 * x! + y!;
      const second: number = 4 * x!;
      const predicted: number = first * (2 - first / 2) + second * (1 - second / 2);
      assert.ok(Math.abs(solution.length / length - 1) < 128 * Number.EPSILON);
      assert.ok(Math.abs(solution.predicted / predicted - 1) < 256 * Number.EPSILON);
    }
  }
});

test("compact pose blocks keep full-design rank, damping and lens variance", (): void => {
  const blocks = { shared: 1, width: 3, offsets: [1, 1, 1, 2, 2, 2] };
  const right = [1, -1, 1, -1, 1, -1];
  for (const gap of [1, 1e-9]) {
    const rows = [[1, 1], [1, 1 + gap], [2, 2], [1, 1], [1, 1 - gap], [2, 2]];
    const expand = rows.map(([a, b], i) => i < 3 ? [a!, b!, 0] : [a!, 0, b!]);
    const compact = () => factorRecoveryDesignStep({ rows, right, blocks }, 1e-6, recoveryStereoChart.budget);
    const full = () => factorRecoveryDesignStep({ rows: expand, right }, 1e-6, recoveryStereoChart.budget);
    if (gap === 1) {
      const a = compact(), b = full();
      assert.equal(a.gradient, b.gradient);
      assert.equal(a.designRatio, b.designRatio);
      assert.deepEqual(a.variances(1), [b.covariance()[0]![0]]);
      for (const damping of [1e-6, 1, 1e6]) assert.deepEqual(a.solve(damping), b.solve(damping));
    } else {
      // Each private column has rank one, but together they duplicate the lens.
      assert.throws(compact, /rank-degenerate/u);
      assert.throws(full, /rank-degenerate/u);
    }
  }
});

test("agrees with independently augmented rows over different physical column scales", (): void => {
  const right: number[] = [2, -1, 1, 4, 0, -2, 1];
  for (const scale of [1e-6, 1, 1e6]) {
    const rows: number[][] = right.map((_, i: number): number[] => [scale * Math.sin(i), Math.cos(i), 1]);
    const scales: number[] = [0, 1, 2].map((k: number): number => Math.hypot(...rows.map((row: number[]): number => row[k]!)));
    const fit: IRecoveryDesignStep = factorRecoveryDesignStep({ rows, right }, 0.1, recoveryStereoChart.budget);
    for (const damping of [1e-12, 0.5, 100]) {
      // The reference appends √λ rows and decomposes the taller design anew.
      const augmented: number[][] = [
        ...rows.map((row: number[]): number[] => row.map((value: number, k: number): number => value / scales[k]!)),
        ...scales.map((_: number, k: number): number[] => scales.map((__: number, j: number): number => (j === k ? Math.sqrt(damping) : 0))),
      ];
      const factors: IAutoMovieSingularDecomposition = AutoMovieGeometryMath.decomposeSingularMatrix(augmented, {
        maxEntries: 64,
        maxSweeps: 64,
      });
      const reference: number[] = scales.map((unit: number, k: number): number =>
        factors.singularValues.reduce((sum: number, sigma: number, i: number): number =>
          sum + (right.reduce((dot: number, value: number, at: number): number => dot + value * factors.leftColumns[i]![at]!, 0) / sigma) * factors.rightColumns[i]![k]!, 0) / unit,
      );
      const result: number[] = fit.solve(damping).step;
      for (const row of rows) {
        const difference: number = row.reduce(
          (sum: number, x: number, i: number): number => sum + x * (reference[i]! - result[i]!), 0,
        );
        // Two Jacobi decompositions that each stay within 1e-12 and a
        // condition bound of ten. Check error in observation units.
        assert.ok(Math.abs(difference) < 2 * 1e-12 * 10 * Math.hypot(...right));
      }
    }
  }
});
