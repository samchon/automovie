import { assert, describe, test } from "../../../../../test/src/support/unit";
import { validateRecoveryMapMetricScaleSet } from "./validateRecoveryMapMetricScaleSet";

describe("validateRecoveryMapMetricScaleSet", (): void => {
  test("admits positive camera scales and three positive scales per point", (): void => {
    assert.doesNotThrow(() => validateRecoveryMapMetricScaleSet({ cameraScales: [1, 2], pointScales: [[1, 1, 1]] }));
  });

  test("refuses a missing, zero or negative scale and a two-scale point", (): void => {
    const refused: [string, number[], number[][]][] = [
      ["no camera scale", [], [[1, 1, 1]]],
      ["a zero camera scale", [0], [[1, 1, 1]]],
      ["a negative point scale", [1], [[1, -1, 1]]],
      ["a two-scale point", [1], [[1, 1]]],
    ];
    for (const [name, camera, points] of refused)
      assert.throws(() => validateRecoveryMapMetricScaleSet({ cameraScales: camera, pointScales: points }), name);
  });
});
