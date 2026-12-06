import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addRasterSheetFrame } from "./addRasterSheetFrame";
import { createRasterSheet } from "./createRasterSheet";
import { finishRasterSheet } from "./finishRasterSheet";
import type { IRasterSheet } from "./IRasterSheet";

/** An opaque 8 × 12 picture of one grey level. */
function grey(level: number): IAutoMovieRasterImage {
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(8 * 12 * 4);
  for (let at: number = 0; at < pixels.length; at += 4) pixels.set([level, level, level, 255], at);
  return { width: 8, height: 12, pixels };
}

/** A sheet of 8 × 12 cells over 9-pixel strips holding `count` pictures. */
function filled(capacity: number, columns: number, count: number): IRasterSheet {
  const sheet: IRasterSheet = createRasterSheet(capacity, columns, 8, 12, "area", 1);
  for (let i: number = 0; i < count; i++) addRasterSheetFrame(sheet, grey(10 * (i + 1)), "");
  return sheet;
}

describe("finishRasterSheet", (): void => {
  test("gives a full sheet's own pixels", (): void => {
    const sheet: IRasterSheet = filled(2, 2, 2);
    assert.equal(finishRasterSheet(sheet), sheet.sheet);
  });

  test("cuts a partly filled sheet to its started rows and first row's cells", (): void => {
    const sizes: [capacity: number, columns: number, count: number, width: number, height: number][] = [
      [50, 10, 2, 16, 21],
      [6, 3, 3, 24, 21],
      [6, 3, 4, 24, 42],
    ];
    for (const [capacity, columns, count, width, height] of sizes) {
      const image: IAutoMovieRasterImage = finishRasterSheet(filled(capacity, columns, count));
      assert.deepEqual([image.width, image.height, image.pixels.length], [width, height, width * height * 4]);
    }
    // The fourth picture opens the second row; its two neighbours stay black.
    const image: IAutoMovieRasterImage = finishRasterSheet(filled(6, 3, 4));
    const at: (x: number, y: number) => number[] = (x: number, y: number): number[] => [...image.pixels.subarray((y * 24 + x) * 4, (y * 24 + x) * 4 + 4)];
    assert.deepEqual(
      [at(0, 0), at(16, 0), at(0, 21), at(8, 21), at(16, 21)],
      [[10, 10, 10, 255], [30, 30, 30, 255], [40, 40, 40, 255], [0, 0, 0, 255], [0, 0, 0, 255]],
    );
  });

  test("keeps a finished picture when another picture is added", (): void => {
    const sheet: IRasterSheet = filled(3, 3, 1);
    const first: IAutoMovieRasterImage = finishRasterSheet(sheet);
    const before: number[] = [...first.pixels];
    addRasterSheetFrame(sheet, grey(90), "");
    assert.deepEqual([first.width, first.height, [...first.pixels]], [8, 21, before]);
    const second: IAutoMovieRasterImage = finishRasterSheet(sheet);
    assert.deepEqual([second.width, [...second.pixels.subarray(8 * 4, 8 * 4 + 4)]], [16, [90, 90, 90, 255]]);
  });

  test("refuses a sheet without a picture", (): void => {
    assert.throws(() => finishRasterSheet(filled(2, 2, 0)), /The sheet has no frames/);
  });
});
