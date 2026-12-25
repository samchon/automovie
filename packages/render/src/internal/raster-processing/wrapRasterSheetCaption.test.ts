import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { wrapRasterSheetCaption } from "./wrapRasterSheetCaption";

describe("wrapRasterSheetCaption", (): void => {
  test("puts as many words on a line as fit the cell width", (): void => {
    // A 32-pixel cell at scale 1 holds floor((32 - 3) / 4) = 7 characters.
    assert.deepEqual(wrapRasterSheetCaption("f30 1.000s beauty", 32, 12), ["f30", "1.000s", "beauty"]);
    assert.deepEqual(wrapRasterSheetCaption("ab cd ef", 32, 12), ["ab cd", "ef"]);
    // Twice the cell height doubles the font, so the same width holds 3 characters.
    assert.deepEqual(wrapRasterSheetCaption("ab cd", 32, 180), ["ab", "cd"]);
  });

  test("measures each letter by its own width in the font it is given", (): void => {
    const font = { ...RASTER_LABEL_FONT, widths: { w: 9 } };
    // 28 pixels less a margin of 3 hold "ww" (20) with one letter of 4 beside it, and not two.
    assert.deepEqual(wrapRasterSheetCaption("wwab", 28, 12, font), ["wwa", "b"]);
  });

  test("breaks a word longer than a line across lines", (): void => {
    assert.deepEqual(wrapRasterSheetCaption("abcdefghij", 32, 12), ["abcdefg", "hij"]);
    assert.deepEqual(wrapRasterSheetCaption("x abcdefghij", 32, 12), ["x", "abcdefg", "hij"]);
  });

  /**
   * Keep the camera option readable at the contact sheet's word boundary.
   */
  test("wraps view options at their separators", (): void => {
    assert.deepEqual(
      wrapRasterSheetCaption("three-quarter@ortho", 75, 12),
      ["three-quarter", "ortho"],
    );
    assert.deepEqual(
      wrapRasterSheetCaption("back@focus=actor", 31, 12),
      ["back", "focus", "actor"],
    );
  });

  test("folds repeated spaces, keeps one empty line for no words, and one character on a cell too narrow", (): void => {
    assert.deepEqual(wrapRasterSheetCaption("  a   b ", 32, 12), ["a b"]);
    assert.deepEqual(wrapRasterSheetCaption("", 32, 12), [""]);
    assert.deepEqual(wrapRasterSheetCaption("   ", 32, 12), [""]);
    assert.deepEqual(wrapRasterSheetCaption("ab", 4, 12), ["a", "b"]);
  });
});
