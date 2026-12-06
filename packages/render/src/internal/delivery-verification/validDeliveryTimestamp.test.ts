import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validDeliveryTimestamp } from "./validDeliveryTimestamp";

describe("validDeliveryTimestamp", (): void => {
  test("judges a timestamp by its time base alone", (): void => {
    assert.equal(validDeliveryTimestamp({ ticks: -5, timeBase: [1, 30] }), true);
    assert.equal(validDeliveryTimestamp({ ticks: 5, timeBase: [0, 30] }), false);
    assert.equal(validDeliveryTimestamp({ ticks: 5, timeBase: [1, 0] }), false);
  });
});
