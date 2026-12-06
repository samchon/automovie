import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryTimestampDenominator } from "./deliveryTimestampDenominator";

describe("deliveryTimestampDenominator", (): void => {
  test("reads the time base denominator", (): void => {
    assert.equal(
      deliveryTimestampDenominator({ ticks: 3, timeBase: [2, 5] }),
      5n,
    );
  });
});
