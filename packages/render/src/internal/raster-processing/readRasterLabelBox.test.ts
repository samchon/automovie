import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { readRasterLabelBox } from "./readRasterLabelBox";

describe("readRasterLabelBox", (): void => {
  test("sizes the box by the font times the scale, at the rounded point, with the glyphs inside its padding", (): void => {
    assert.deepEqual(readRasterLabelBox({ width: 100, height: 50 }, "ab", 2, { x: 10.4, y: 10.6 }), {
      left: 10,
      top: 11,
      width: 22,
      height: 18,
      glyphs: { left: 14, top: 15, width: 14, height: 10 },
    });
  });

  test("follows the font it is given", (): void => {
    assert.deepEqual(
      readRasterLabelBox({ width: 100, height: 50 }, "ab", 1, { x: 0, y: 45 }, { ...RASTER_LABEL_FONT, padding: 3 }),
      {
        left: 0,
        top: 39,
        width: 13,
        height: 11,
        glyphs: { left: 3, top: 42, width: 7, height: 5 },
      },
    );
  });

  test("measures the spelling of a character the font lacks", (): void => {
    // "[1f600]" is seven glyphs of four columns, less one, in a padding of four.
    assert.equal(readRasterLabelBox({ width: 100, height: 50 }, "\u{1F600}", 1, { x: 0, y: 0 }).width, 31);
  });

  test("slides the box back inside the raster and never past its origin", (): void => {
    assert.deepEqual(readRasterLabelBox({ width: 100, height: 50 }, "ab", 2, { x: 90, y: 45 }), {
      left: 78,
      top: 32,
      width: 22,
      height: 18,
      glyphs: { left: 82, top: 36, width: 14, height: 10 },
    });
    assert.deepEqual(readRasterLabelBox({ width: 10, height: 5 }, "hello", 1, { x: -3, y: 4 }), {
      left: 0,
      top: 0,
      width: 10,
      height: 5,
      glyphs: { left: 2, top: 2, width: 6, height: 1 },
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
