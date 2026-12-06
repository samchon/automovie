import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectionTriple } from "./formatInspectionTriple";

describe("formatInspectionTriple", (): void => {
  test("joins the three coordinates with commas", (): void => {
    assert.equal(formatInspectionTriple({ x: 1, y: -2.5, z: 0 }), "1,-2.5,0");
  });
});
