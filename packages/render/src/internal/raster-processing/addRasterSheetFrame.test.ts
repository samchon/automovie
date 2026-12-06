import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addRasterSheetFrame } from "./addRasterSheetFrame";
import { createRasterSheet } from "./createRasterSheet";
import type { IRasterSheet } from "./IRasterSheet";

/** An opaque picture whose grey level each pixel takes from `level`. */
function picture(width: number, height: number, level: (x: number, y: number) => number): IAutoMovieRasterImage {
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(width * height * 4);
  for (let y: number = 0; y < height; y++)
    for (let x: number = 0; x < width; x++) {
      const value: number = level(x, y);
      pixels.set([value, value, value, 255], (y * width + x) * 4);
    }
  return { width, height, pixels };
}

/** The RGBA of one pixel. */
function rgba(image: IAutoMovieRasterImage, x: number, y: number): number[] {
  const at: number = (y * image.width + x) * 4;
  return [...image.pixels.subarray(at, at + 4)];
}

/** Columns alternating between 0 and 200, twice the 8 × 12 cell. */
const STRIPED: IAutoMovieRasterImage = picture(16, 24, (x: number): number => (x % 2 === 0 ? 0 : 200));

describe("addRasterSheetFrame", (): void => {
  test("averages the source pixels each cell pixel covers under area reduction", (): void => {
    const sheet: IRasterSheet = createRasterSheet(2, 2, 8, 12, "area", 1);
    addRasterSheetFrame(sheet, STRIPED, "");
    for (let y: number = 0; y < 12; y++)
      for (let x: number = 0; x < 8; x++) assert.deepEqual(rgba(sheet.sheet, x, y), [100, 100, 100, 255], `${x},${y}`);
    assert.equal(sheet.count, 1);
  });

  test("copies the source pixel under each cell pixel's centre under nearest reduction", (): void => {
    // Cell column x samples source column 2x + 1, always a 200 column.
    const sheet: IRasterSheet = createRasterSheet(1, 1, 8, 12, "nearest", 1);
    addRasterSheetFrame(sheet, STRIPED, "");
    for (let y: number = 0; y < 12; y++)
      for (let x: number = 0; x < 8; x++) assert.deepEqual(rgba(sheet.sheet, x, y), [200, 200, 200, 255], `${x},${y}`);
  });

  test("writes the caption in white on the dark strip under the cell", (): void => {
    // The dash glyph is the middle of five font rows, two pixels in from the
    // strip's corner: strip row 4, columns 2 to 4, sheet row 12 + 4.
    const sheet: IRasterSheet = createRasterSheet(1, 1, 8, 12, "area", 1);
    addRasterSheetFrame(sheet, STRIPED, "-");
    for (let y: number = 12; y < 21; y++)
      for (let x: number = 0; x < 8; x++) {
        const white: boolean = y === 16 && x >= 2 && x <= 4;
        assert.deepEqual(rgba(sheet.sheet, x, y), white ? [255, 255, 255, 255] : [16, 16, 16, 255], `${x},${y}`);
      }
  });

  test("fills cells in row-major order and refuses a full sheet", (): void => {
    const sheet: IRasterSheet = createRasterSheet(3, 2, 8, 12, "area", 1);
    addRasterSheetFrame(sheet, picture(8, 12, (): number => 50), "");
    addRasterSheetFrame(sheet, picture(8, 12, (): number => 60), "");
    addRasterSheetFrame(sheet, picture(8, 12, (): number => 70), "");
    // Rows are 21 pixels tall: the third cell starts at row 21 of column 0.
    assert.deepEqual(
      [rgba(sheet.sheet, 0, 0), rgba(sheet.sheet, 8, 0), rgba(sheet.sheet, 0, 21), rgba(sheet.sheet, 8, 21)],
      [[50, 50, 50, 255], [60, 60, 60, 255], [70, 70, 70, 255], [0, 0, 0, 255]],
    );
    assert.throws(() => addRasterSheetFrame(sheet, STRIPED, ""), /The sheet is full/);
  });
});
