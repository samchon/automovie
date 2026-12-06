import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkFootStanceSpan } from "./walkFootStanceSpan";

describe("walkFootStanceSpan", () => {
  test("measures a stance with both events from its strike to its toe-off", () => {
    assert.equal(walkFootStanceSpan(1, 1.75, 0.6, 20, 0.36), 0.75);
  });

  test("takes the landing for a raised gait's closing stance", () => {
    assert.equal(walkFootStanceSpan(2, Infinity, 0.15, 20, 0.36), 0.36);
  });

  test("takes the cruising stance for a flat closing stance and any opening stance", () => {
    assert.equal(walkFootStanceSpan(2, Infinity, 0.6, 0, 0.36), 0.6);
    assert.equal(walkFootStanceSpan(-Infinity, 0.5, 0.2, 20, 0.36), 0.2);
  });
});
