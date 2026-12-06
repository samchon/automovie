import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertMetricRasterBudget } from "./assertMetricRasterBudget";

describe("assertMetricRasterBudget", (): void => {
  test("admits a raster up to and including the pixel budget", (): void => {
    assertMetricRasterBudget(1, 1, 1);
    assertMetricRasterBudget(100, 50, 5_000);
  });

  test("refuses an empty side or an area one pixel over the budget", (): void => {
    for (const [width, height, budget] of [[0, 10, 100], [10, 0, 100], [-1, 10, 100], [101, 50, 5_049]] as const)
      assert.throws(
        () => assertMetricRasterBudget(width, height, budget),
        /positive bounded physical pixel dimensions/,
        `${width}x${height} within ${budget}`,
      );
  });
});
