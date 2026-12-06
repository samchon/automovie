import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { computeRecoveryCubicBasis } from "./computeRecoveryCubicBasis";

describe("computeRecoveryCubicBasis", (): void => {
  test("returns endpoint interpolation and the ordered cubic weights at one quarter", (): void => {
    assert.deepEqual(computeRecoveryCubicBasis(0), [1, 0, 0, 0]);
    assert.deepEqual(computeRecoveryCubicBasis(1), [0, 0, 0, 1]);
    assert.deepEqual(computeRecoveryCubicBasis(0.25), [27 / 64, 27 / 64, 9 / 64, 1 / 64]);
  });

  test("partitions unity across the unit interval", (): void => {
    for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const sum: number = computeRecoveryCubicBasis(t).reduce((a: number, b: number): number => a + b, 0);
      assert.ok(Math.abs(sum - 1) <= 1e-15, `weights at ${t} sum to ${sum}`);
    }
    assert.deepEqual(computeRecoveryCubicBasis(0.5), [1 / 8, 3 / 8, 3 / 8, 1 / 8]);
  });
});
