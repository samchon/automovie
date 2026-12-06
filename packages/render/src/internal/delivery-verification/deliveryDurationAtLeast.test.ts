import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryDurationAtLeast } from "./deliveryDurationAtLeast";

describe("deliveryDurationAtLeast", (): void => {
  test("admits an interval exactly as long as the minimum", (): void => {
    assert.equal(
      deliveryDurationAtLeast(
        { ticks: 1, timeBase: [1, 4] },
        { ticks: 3, timeBase: [1, 4] },
        { ticks: 1, timeBase: [1, 2] },
      ),
      true,
    );
  });

  test("refuses an interval one millisecond short across clocks", (): void => {
    // From 0 to 1/2 s against a 501 ms minimum.
    assert.equal(
      deliveryDurationAtLeast(
        { ticks: 0, timeBase: [1, 30] },
        { ticks: 24_000, timeBase: [1, 48_000] },
        { ticks: 501, timeBase: [1, 1000] },
      ),
      false,
    );
  });

  test("admits any interval against a zero minimum", (): void => {
    assert.equal(
      deliveryDurationAtLeast(
        { ticks: 2, timeBase: [1, 30] },
        { ticks: 2, timeBase: [1, 30] },
        { ticks: 0, timeBase: [1, 1] },
      ),
      true,
    );
  });
});
