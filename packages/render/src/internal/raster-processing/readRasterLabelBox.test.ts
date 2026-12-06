import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRasterLabelBox } from "./readRasterLabelBox";

describe("readRasterLabelBox", (): void => {
  test("sizes four columns per glyph plus three, nine rows, all times the scale, at the rounded point", (): void => {
    assert.deepEqual(readRasterLabelBox({ width: 100, height: 50 }, "ab", 2, { x: 10.4, y: 10.6 }), {
      left: 10,
      top: 11,
      width: 22,
      height: 18,
    });
  });

  test("counts code points rather than UTF-16 units", (): void => {
    assert.equal(readRasterLabelBox({ width: 100, height: 50 }, "\u{1F600}", 1, { x: 0, y: 0 }).width, 7);
  });

  test("slides the box back inside the raster and never past its origin", (): void => {
    assert.deepEqual(readRasterLabelBox({ width: 100, height: 50 }, "ab", 2, { x: 90, y: 45 }), {
      left: 78,
      top: 32,
      width: 22,
      height: 18,
    });
    assert.deepEqual(readRasterLabelBox({ width: 10, height: 5 }, "hello", 1, { x: -3, y: 4 }), {
      left: 0,
      top: 0,
      width: 10,
      height: 5,
    });
  });

  test("refuses a scale that is not positive", (): void => {
    for (const scale of [0, -1])
      assert.throws(
        () => readRasterLabelBox({ width: 10, height: 10 }, "a", scale, { x: 0, y: 0 }),
        /^Error: Label scale must be a positive integer$/,
      );
  });
});
