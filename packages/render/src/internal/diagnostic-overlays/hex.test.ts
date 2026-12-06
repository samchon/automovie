import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { format } from "./format";
import { hex } from "./hex";
import { formatInspectionFour } from "./formatInspectionFour";

test("writes a packed RGB colour as six lowercase hex digits", () => {
  assert.equal(hex(0xff8000), "ff8000");
  assert.equal(hex(0x0000ff), "0000ff");
  assert.equal(hex(0), "000000");
});

test("writes numbers at four and at twelve significant digits without trailing zeros", () => {
  assert.equal(formatInspectionFour(3.14159265), "3.142");
  assert.equal(formatInspectionFour(2), "2");
  assert.equal(formatInspectionFour(0.000123456), "0.0001235");
  assert.equal(format(0.1 + 0.2), "0.3");
  assert.equal(format(1 / 3), "0.333333333333");
});
