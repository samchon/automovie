import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readInspectionNumber } from "./readInspectionNumber";

describe("readInspectionNumber", (): void => {
  test("reads signed decimals with optional fraction and exponent, and surrounding space", (): void => {
    const cases: readonly [string, number][] = [
      ["0", 0],
      ["-1.5", -1.5],
      ["+2.", 2],
      [".25", 0.25],
      ["1e3", 1000],
      ["1.5E-2", 0.015],
      ["  7 ", 7],
    ];
    for (const [text, value] of cases) assert.equal(readInspectionNumber(text), value, text);
  });

  test("reads unsigned hexadecimal, octal and binary integers in either case", (): void => {
    assert.equal(readInspectionNumber("0xFF"), 255);
    assert.equal(readInspectionNumber("0O17"), 15);
    assert.equal(readInspectionNumber("0b101"), 5);
  });

  test("refuses text that is not one numeric literal", (): void => {
    for (const text of ["", " ", "abc", "1,2", "1 2", "Infinity", "NaN", "-0x10", "0x", "1e", "..5", "0b2", "0o8"])
      assert.equal(readInspectionNumber(text), null, JSON.stringify(text));
  });

  test("admits magnitudes up to the largest safe integer and refuses beyond it", (): void => {
    assert.equal(readInspectionNumber(String(Number.MAX_SAFE_INTEGER)), Number.MAX_SAFE_INTEGER);
    assert.equal(readInspectionNumber(`-${Number.MAX_SAFE_INTEGER}`), -Number.MAX_SAFE_INTEGER);
    assert.equal(readInspectionNumber("9007199254740992"), null);
    assert.equal(readInspectionNumber("1e400"), null);
  });
});
