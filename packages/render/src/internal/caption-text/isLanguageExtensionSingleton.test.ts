import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLanguageExtensionSingleton } from "./isLanguageExtensionSingleton";

describe("isLanguageExtensionSingleton", (): void => {
  test("admits one alphanumeric character other than the private-use x", (): void => {
    for (const value of ["0", "9", "a", "u", "t", "A", "Z"])
      assert.equal(isLanguageExtensionSingleton(value), true, value);
  });

  test("refuses x, X, longer text and other characters", (): void => {
    for (const value of ["x", "X", "", "ab", "-", "é"])
      assert.equal(isLanguageExtensionSingleton(value), false, value);
  });
});
