import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { deliveryTimestampDenominator } from "./deliveryTimestampDenominator";

describe("deliveryTimestampDenominator", (): void => {
  test("reads the time base denominator", (): void => {
    assert.equal(
      deliveryTimestampDenominator({ ticks: 3, timeBase: [2, 5] }),
      5n,
    );
  });
});
