import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measureRecoveryHomographyErrors } from "./measureRecoveryHomographyErrors";

describe("measureRecoveryHomographyErrors", (): void => {
  const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  test("measures forward and backward transfers in their own pixel grids", (): void => {
    const model = {
      matrix: [2, 0, 4, 0, 2, 6, 0, 0, 1],
      inverse: [0.5, 0, -2, 0, 0.5, -3, 0, 0, 1],
    };
    const residuals: (number | null)[] = measureRecoveryHomographyErrors(
      model,
      [[1, 2], [3, 4]],
      [[6, 10], [14, 14]],
    );
    assert.equal(residuals[0], 0);
    // The forward error is four pixels, and the backward error is two.
    assert.ok(Math.abs(residuals[1]! - Math.sqrt(10)) <= 1e-14);
  });

  test("measures the symmetric transfer of the identity", (): void => {
    const [displaced, aligned] = measureRecoveryHomographyErrors(
      { matrix: identity, inverse: identity },
      [[0, 0], [1, 1]],
      [[3, 4], [1, 1]],
    );
    assert.ok(displaced !== undefined && displaced !== null && Math.abs(displaced - 5) <= 1e-12, "five pixels apart");
    assert.ok(aligned !== undefined && aligned !== null && Math.abs(aligned) <= 1e-12, "no transfer error");
  });

  test("retains a null transfer at projective infinity and on overflow", (): void => {
    const reciprocal: number[] = [0, 0, 1, 0, 1, 0, 1, 0, 0];
    assert.deepEqual(
      measureRecoveryHomographyErrors({ matrix: reciprocal, inverse: reciprocal }, [[0, 3], [2, 4]], [[1, 3], [0.5, 2]]),
      [null, 0],
    );
    assert.deepEqual(
      measureRecoveryHomographyErrors({ matrix: [1, 0, 0, 0, 1, 0, 0, 0, 0], inverse: identity }, [[1, 2]], [[1, 2]]),
      [null],
      "a transfer to infinity",
    );
    assert.deepEqual(
      measureRecoveryHomographyErrors({ matrix: [Number.MAX_VALUE, ...identity.slice(1)], inverse: identity }, [[2, 0]], [[0, 0]]),
      [null],
      "an overflowing projective action has no transfer",
    );
    assert.deepEqual(
      measureRecoveryHomographyErrors({ matrix: identity, inverse: identity }, [[Number.NaN, 0]], [[0, 0]]),
      [null],
      "a NaN pixel returns null",
    );
  });

  test("refuses unpaired points", (): void => {
    assert.throws(
      () => measureRecoveryHomographyErrors({ matrix: identity, inverse: identity }, [[0, 0]], []),
      /paired transfer points required/u,
    );
  });
});
