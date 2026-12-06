import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateRecoveryMapMetricScales } from "./validateRecoveryMapMetricScales";

describe("validateRecoveryMapMetricScales", (): void => {
  test("admits positive camera scales and three positive scales per point", (): void => {
    assert.doesNotThrow(() => validateRecoveryMapMetricScales([1, 2], [[1, 1, 1]]), "one point");
    assert.doesNotThrow(() => validateRecoveryMapMetricScales([Number.MIN_VALUE], []), "no point");
  });

  test("refuses a missing, zero or negative scale and a point of another width", (): void => {
    const refused: readonly [string, number[], number[][]][] = [
      ["no camera scale", [], [[1, 1, 1]]],
      ["a zero camera scale", [1, 0], [[1, 1, 1]]],
      ["a zero point scale", [1], [[1, 1, 0]]],
      ["a negative point scale", [1], [[1, -1, 1]]],
      ["a two-scale point", [1], [[1, 1]]],
      ["a four-scale point", [1], [[1, 1, 1, 1]]],
    ];
    for (const [name, camera, points] of refused)
      assert.throws(() => validateRecoveryMapMetricScales(camera, points), /matching positive original scales/u, name);
  });
});
