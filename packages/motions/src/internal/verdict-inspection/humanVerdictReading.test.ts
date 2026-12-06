import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanVerdictReading } from "./humanVerdictReading";

describe("humanVerdictReading", () => {
  test("reads metres in millimetres to a tenth", () => {
    assert.equal(humanVerdictReading(0.01234, "m"), "12.3 mm");
  });

  test("reads other units to three places, and an infinite value as infinite", () => {
    assert.equal(humanVerdictReading(1.23456, "degrees"), "1.235 degrees");
    assert.equal(humanVerdictReading(Infinity, "degrees"), "infinite degrees");
  });
});
