import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkFootStanceLanding } from "./walkFootStanceLanding";

describe("walkFootStanceLanding", () => {
  test("lasts two step periods less a walking swing of 0.8 of a period", () => {
    // (2 - 0.8) x 0.3 s.
    assert.ok(Math.abs(walkFootStanceLanding(0.3) - 0.36) <= 1e-15);
    assert.ok(Math.abs(walkFootStanceLanding(0.5) - 0.6) <= 1e-15);
  });
});
