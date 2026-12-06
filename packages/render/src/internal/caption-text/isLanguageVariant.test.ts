import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLanguageVariant } from "./isLanguageVariant";

describe("isLanguageVariant", (): void => {
  test("admits five to eight characters, or four starting with a digit", (): void => {
    for (const value of ["rozaj", "valencia", "1901", "1994"])
      assert.equal(isLanguageVariant(value), true, value);
  });

  test("refuses shorter, longer and four-letter subtags", (): void => {
    for (const value of ["latn", "abc", "abcdefghi", ""])
      assert.equal(isLanguageVariant(value), false, value);
  });
});
