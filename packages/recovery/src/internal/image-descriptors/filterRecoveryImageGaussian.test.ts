import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { filterRecoveryImageGaussian } from "./filterRecoveryImageGaussian";

describe("filterRecoveryImageGaussian", (): void => {
  test("reflects the border for one-pixel Gaussian neighbours and differentiates on the chosen axis", (): void => {
    // Radius is one at sigma=1/4. The two neighbours weigh exp(-8).
    const expected: number = Math.exp(-8) / (1 + 2 * Math.exp(-8));
    const impulse: Float64Array = Float64Array.of(1, 0, 0);
    const blurred: Float64Array = filterRecoveryImageGaussian(impulse, 3, 1, 0.25);
    assert.ok(blurred.every((value: number, i: number): boolean => Math.abs(value - [1 - expected, expected, 0][i]) <= 1e-14));
    const derivX: Float64Array = filterRecoveryImageGaussian(impulse, 3, 1, 0.25, "x");
    assert.ok(derivX.every((value: number, i: number): boolean => Math.abs(value - [-16 * expected, -16 * expected, 0][i]) <= 1e-14));
    assert.deepEqual(filterRecoveryImageGaussian(impulse, 3, 1, 0.25, "y"), new Float64Array(3));
  });

  test("applies normalized reflected Gaussian smoothing and derivatives", (): void => {
    // Half-sample reflection at the border means the same sampled weights
    // multiply the mirrored pixel values.

    const constant: Float64Array = new Float64Array(12).fill(5);
    const blurred: Float64Array = filterRecoveryImageGaussian(
      constant,
      4,
      3,
      2,
    );
    const slope: Float64Array = filterRecoveryImageGaussian(
      constant,
      4,
      3,
      2,
      "x",
    );
    assert.equal(
      Array.from(blurred).every((value: number): boolean =>
        nclose(value, 5, 1e-12),
      ),
      true,
      "a constant chart stays constant",
    );
    assert.equal(
      Array.from(slope).every((value: number): boolean =>
        nclose(value, 0, 1e-12),
      ),
      true,
      "a constant chart has no slope",
    );

    const impulse: Float64Array = new Float64Array(81);
    impulse[4 * 9 + 4] = 1;
    // The kernel is exp(-d² / 2) at whole distances up to four, divided by its
    // sum. The filter is that kernel along both axes, so the centre has its
    // square, and the slope at distance one is minus the weight there.
    function weight(distance: number): number {
      return Math.exp((-distance * distance) / 2);
    }
    const sum: number = [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce(
      (total: number, distance: number): number => total + weight(distance), 0,
    );
    const centre: Float64Array = filterRecoveryImageGaussian(
      impulse,
      9,
      9,
      1,
    );
    const derivative: Float64Array = filterRecoveryImageGaussian(
      impulse,
      9,
      9,
      1,
      "x",
    );
    assert.equal(
      nclose(centre[4 * 9 + 4], (weight(0) / sum) ** 2, 1e-12),
      true,
      "the impulse response at the centre",
    );
    assert.equal(
      nclose(derivative[4 * 9 + 5], (-weight(1) * weight(0)) / sum ** 2, 1e-12),
      true,
      "the derivative beside the impulse",
    );
  });
});
