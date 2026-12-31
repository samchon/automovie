import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { calibrateRecoveryEpipolarMatrix } from "./calibrateRecoveryEpipolarMatrix";

describe("calibrateRecoveryEpipolarMatrix", (): void => {
  test("normalizes the pixel matrix and admits all four pose branches", (): void => {
    /**
     * These orthogonal input columns need no Jacobi rotation. The chart products,
     * normalization and sign comparisons use fewer than 64 rounded operations.
     */
    const tolerance: number = 64 * Number.EPSILON;
    const projected = calibrateRecoveryEpipolarMatrix(
      [0, 0, 0, 0, 0, -2, 4, 0, -6],
      recoveryStereoChart.first,
      recoveryStereoChart.second,
      recoveryStereoChart.budget.maxSingularSweeps,
    );
    const sign: number = projected.fundamental[6]! >= 0 ? 1 : -1;
    const alternated: number[] = [0, -1, 0, -1, 0, 0, 0, 0, -1];
    assert.ok(
      projected.fundamental.every((value: number, index: number): boolean =>
        nclose(value, (sign * recoveryStereoChart.fundamental[index]!) / Math.sqrt(66), tolerance),
      ),
      "normalized pixel matrix",
    );
    assert.ok(nclose(projected.relativeProjectionDiscrepancy, Math.sqrt(1 / 10), tolerance), "projection discrepancy");
    assert.equal(projected.poses.length, 4, "four poses");
    for (const rotation of [recoveryStereoChart.pose.rotation, alternated])
      for (const side of [-1, 1])
        assert.ok(
          projected.poses.some(
            (pose): boolean =>
              pose.rotation.every((value: number, index: number): boolean => nclose(value, rotation[index]!, tolerance)) &&
              nclose(pose.translation[0], side, tolerance) &&
              nclose(pose.translation[1], 0, tolerance) &&
              nclose(pose.translation[2], 0, tolerance),
          ),
          "both unit translations on each rotation branch",
        );
  });

  test("refuses a rank-one fundamental matrix", (): void => {
    assert.throws(
      () => calibrateRecoveryEpipolarMatrix([1, 0, 0, 0, 0, 0, 0, 0, 0], recoveryStereoChart.first, recoveryStereoChart.second, recoveryStereoChart.budget.maxSingularSweeps),
      /two resolved directions required/u,
    );
  });
});
