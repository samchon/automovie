import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { invalid } from "./invalid";

describe("invalid", () => {
  test("describes the axis, its value and its admitted range", () => {
    assert.deepEqual(invalid("load", 80, 0, 40, "kg"), {
      success: false,
      kind: "parameter",
      axis: "load",
      value: 80,
      feasible: { kind: "range", minimum: 0, maximum: 40, unit: "kg" },
      reason: "load cannot be 80 at this walking rate",
      fix: "give a load between 0 and 40 kg",
    });
  });
});
