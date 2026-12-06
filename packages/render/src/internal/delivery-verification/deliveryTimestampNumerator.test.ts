import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryTimestampNumerator } from "./deliveryTimestampNumerator";

describe("deliveryTimestampNumerator", (): void => {
  test("multiplies the ticks by the time base numerator exactly", (): void => {
    assert.equal(deliveryTimestampNumerator({ ticks: 3, timeBase: [2, 5] }), 6n);
    // 2^53 * 3 lies beyond the exact double range.
    assert.equal(
      deliveryTimestampNumerator({ ticks: 2 ** 53, timeBase: [3, 1] }),
      27_021_597_764_222_976n,
    );
  });
});
