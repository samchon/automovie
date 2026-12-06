import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRasterSheet } from "./createRasterSheet";
import type { IRasterSheet } from "./IRasterSheet";

describe("createRasterSheet", (): void => {
  test("allocates opaque black rows of cells over one caption strip each", (): void => {
    // An 8 × 12 cell takes a 9-pixel strip, so a row is 21 pixels tall.
    const sheet: IRasterSheet = createRasterSheet(6, 3, 8, 12, "area", 1);
    assert.deepEqual(
      [sheet.sheet.width, sheet.sheet.height, sheet.strip, sheet.count],
      [24, 42, 9, 0],
    );
    for (let at: number = 0; at < sheet.sheet.pixels.length; at += 4)
      assert.deepEqual([...sheet.sheet.pixels.subarray(at, at + 4)], [0, 0, 0, 255]);
  });

  test("is as wide as the first row and as tall as the rows the capacity needs", (): void => {
    const sizes: [capacity: number, columns: number, width: number, height: number][] = [
      [2, 10, 16, 21],
      [7, 3, 24, 63],
      [3, 3, 24, 21],
    ];
    for (const [capacity, columns, width, height] of sizes) {
      const sheet: IRasterSheet = createRasterSheet(capacity, columns, 8, 12, "nearest", 1);
      assert.deepEqual([sheet.sheet.width, sheet.sheet.height], [width, height], `${capacity}/${columns}`);
    }
    // Two lines take a 15-pixel strip.
    assert.equal(createRasterSheet(1, 1, 8, 12, "area", 2).sheet.height, 27);
  });

  test("refuses a size that is not positive and a sheet above 64 megapixels", (): void => {
    const sizes: [number, number, number, number, number][] = [
      [0, 1, 8, 12, 1],
      [1, -1, 8, 12, 1],
      [1, 1, 0, 12, 1],
      [1, 1, 8, -12, 1],
      [1, 1, 8, 12, 0],
    ];
    for (const [capacity, columns, width, height, lines] of sizes)
      assert.throws(() => createRasterSheet(capacity, columns, width, height, "area", lines), /must be positive integers/);
    // 8,000 × 8,000 cells take an 801-pixel strip: 8,000 × 8,801 pixels.
    assert.throws(() => createRasterSheet(1, 1, 8000, 8000, "area", 1), /exceeds 64 megapixels/);
  });
});
