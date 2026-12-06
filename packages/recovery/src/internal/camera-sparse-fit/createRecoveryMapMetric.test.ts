import type { IAutoMovieRecoveryMapMetric } from "@automovie/interface";

import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryMapMetric } from "./createRecoveryMapMetric";

describe("createRecoveryMapMetric", (): void => {
  // One landmark with an identity point factor and no camera coupling, and
  // reduced camera rows (3) and (4), whose QR factor is ±5.
  const triangles: number[][][] = [
    [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
    ],
  ];
  const reduced: number[][] = [[3], [4]];

  test("factors the reduced camera rows into the camera block of the metric", (): void => {
    const metric: IAutoMovieRecoveryMapMetric = createRecoveryMapMetric(triangles, reduced, [[1, 1, 1]], [1], chart.budget);
    assert.equal(metric.width, 4);
    // The camera covector 10 whitens to ±2 and the point covector stays as it
    // is, so the whitened squared length is 4 + 1 + 4 + 4.
    const row = metric.whiten({ indices: [0, 1, 2, 3], values: [10, 1, 2, 2], offset: 3 });
    assert.equal(row.offset, 3, "offset");
    assert.ok(Math.abs(row.values.reduce((sum: number, value: number): number => sum + value * value, 0) - 13) <= 16 * Number.EPSILON);
  });

  test("divides by the original column scales", (): void => {
    // Doubling every column scale halves every whitened component.
    const unit = createRecoveryMapMetric(triangles, reduced, [[1, 1, 1]], [1], chart.budget).whiten({
      indices: [0, 1, 2, 3],
      values: [10, 1, 2, 2],
      offset: 0,
    });
    const doubled = createRecoveryMapMetric(triangles, reduced, [[2, 2, 2]], [2], chart.budget).whiten({
      indices: [0, 1, 2, 3],
      values: [10, 1, 2, 2],
      offset: 0,
    });
    unit.values.forEach((value: number, at: number): void =>
      assert.ok(Math.abs(doubled.values[at] - value / 2) <= 16 * Number.EPSILON, `component ${at}`),
    );
  });

  test("inverts its covector whitening", (): void => {
    const metric: IAutoMovieRecoveryMapMetric = createRecoveryMapMetric(triangles, reduced, [[1, 2, 4]], [3], chart.budget);
    const physical: number[] = [10, -1, 2, 6];
    const whitened = metric.whiten({ indices: [0, 1, 2, 3], values: physical, offset: 0 }).values;
    metric.toPhysicalCovector(whitened).forEach((value: number, at: number): void =>
      assert.ok(Math.abs(value - physical[at]) <= 64 * Number.EPSILON, `component ${at}`),
    );
  });

  test("refuses reduced rows beyond the linear entry budget", (): void => {
    assert.throws(() => createRecoveryMapMetric(triangles, reduced, [[1, 1, 1]], [1], { ...chart.budget, maxLinearEntries: 1 }));
  });
});
