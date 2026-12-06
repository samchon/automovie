import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateHumanPolygonColors } from "./validateHumanPolygonColors";

describe("validateHumanPolygonColors", (): void => {
  test("admits absent colours and every 24-bit RGB value, ends included", (): void => {
    validateHumanPolygonColors();
    validateHumanPolygonColors({ head: 0, chest: 0xffffff });
  });

  test("refuses values outside 24-bit RGB", (): void => {
    for (const value of [-1, 0x1000000])
      assert.throws((): void => validateHumanPolygonColors({ head: value }), /RGB hex integers/u);
  });
});
