import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterLabel } from "./measureRasterLabel";

describe("measureRasterLabel", (): void => {
  test("adds the glyphs, the space between them and the padding around them", (): void => {
    assert.deepEqual(measureRasterLabel(1), { columns: 7, rows: 9 });
    assert.deepEqual(measureRasterLabel(2), { columns: 11, rows: 9 });
  });

  test("follows another font in every size", (): void => {
    assert.deepEqual(measureRasterLabel(2, { ...RASTER_LABEL_FONT, padding: 3 }), { columns: 13, rows: 11 });
    // Two glyphs of 5 columns, 2 between them, 1 on each side.
    assert.deepEqual(
      measureRasterLabel(2, { glyphWidth: 5, glyphHeight: 7, spacing: 2, padding: 1, glyphs: {} }),
      { columns: 14, rows: 9 },
    );
  });
});
