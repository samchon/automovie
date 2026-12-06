import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isWebVttIdentifier } from "./isWebVttIdentifier";

describe("isWebVttIdentifier", (): void => {
  test("accepts any nonempty text without a line break or arrow", (): void => {
    for (const value of ["a", "cue 1", "->", "--", "é—>", "a->b"])
      assert.equal(isWebVttIdentifier(value), true, value);
  });

  test("refuses empty text, line breaks and the cue timing arrow", (): void => {
    for (const value of ["", "a\nb", "a\rb", "\r\n", "a-->b", "-->"])
      assert.equal(isWebVttIdentifier(value), false, JSON.stringify(value));
  });
});
