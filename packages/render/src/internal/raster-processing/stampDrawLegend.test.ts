import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stampDrawLegend } from "./stampDrawLegend";

describe("stampDrawLegend", (): void => {
  const legend: IAutoMovieInspectionLegendEntry[] = [
    { label: "trail", color: 0x3070c0, count: 1 },
    { label: "drift", color: 0x7b4fa8, count: 2 },
  ];
  // At scale 1 a row is 9 px; "trail 1" is 7 characters, so its stamped box is
  // 4 + 7 * 4 - 1 = 31 px wide and the block 9 + 31 = 40 px by 2 * 9 = 18 px.
  const BLOCK_WIDTH: number = 40;

  /** A 100 x 60 grey picture with 15 px dark squares at the given corners. */
  function picture(...squares: readonly (readonly [number, number])[]): IAutoMovieRasterImage {
    const pixels: Uint8ClampedArray = new Uint8ClampedArray(100 * 60 * 4);
    for (let offset: number = 0; offset < pixels.length; offset += 4)
      pixels.set([200, 200, 200, 255], offset);
    for (const [left, top] of squares)
      for (let y: number = top; y < top + 15; y++)
        for (let x: number = left; x < left + 15; x++)
          pixels.set([40, 40, 40, 255], (y * 100 + x) * 4);
    return { width: 100, height: 60, pixels };
  }

  function rgb(image: IAutoMovieRasterImage, x: number, y: number): number[] {
    const offset: number = (y * image.width + x) * 4;
    return Array.from(image.pixels.subarray(offset, offset + 3));
  }

  test("tries bottom-left, bottom-right, top-right then top-left and keeps the least covering", (): void => {
    const right: number = 100 - BLOCK_WIDTH + 9;
    const cases: readonly (readonly [string, readonly (readonly [number, number])[], number, number])[] = [
      ["empty picture", [], 9, 42],
      ["bottom-left drawn", [[0, 45]], right, 42],
      ["both bottoms drawn", [[0, 45], [85, 45]], right, 0],
      ["three corners drawn", [[0, 45], [85, 45], [85, 0]], 9, 0],
      // Equal cover everywhere: the earlier corner keeps the tie.
      ["every corner drawn", [[0, 45], [85, 45], [85, 0], [0, 0]], 9, 42],
    ];
    for (const [name, squares, x, y] of cases)
      assert.deepEqual(stampDrawLegend(picture(...squares), legend, 1)[0], { text: "trail 1", x, y }, name);
  });

  test("paints one opaque swatch per row and returns each row's text beside it", (): void => {
    const image: IAutoMovieRasterImage = picture([0, 45]);
    const labels = stampDrawLegend(image, legend, 1);
    assert.deepEqual(labels.map(({ text, y }): [string, number] => [text, y]), [["trail 1", 42], ["drift 2", 51]]);
    const left: number = 100 - BLOCK_WIDTH;
    assert.deepEqual(rgb(image, left, 42), [0x30, 0x70, 0xc0]);
    assert.deepEqual(rgb(image, left + 8, 59), [0x7b, 0x4f, 0xa8]);
    assert.equal(image.pixels[(59 * 100 + left + 8) * 4 + 3], 255);
    // Only the swatches are painted: the texts' area and the figure stay.
    assert.deepEqual(rgb(image, left + 9, 42), [200, 200, 200]);
    assert.deepEqual(rgb(image, 2, 50), [40, 40, 40]);
  });

  test("scales rows with the label stamp and clamps the block to the picture", (): void => {
    // At scale 2 two 18 px rows need 36 px; a 30 px picture clamps the block
    // to its height, so the top row starts at 0 and the second is clipped.
    const image: IAutoMovieRasterImage = {
      width: 100,
      height: 30,
      pixels: new Uint8ClampedArray(100 * 30 * 4),
    };
    assert.deepEqual(stampDrawLegend(image, legend, 2), [
      { text: "trail 1", x: 18, y: 0 },
      { text: "drift 2", x: 18, y: 18 },
    ]);
    assert.deepEqual(rgb(image, 17, 29), [0x7b, 0x4f, 0xa8]);
  });

  test("returns and paints nothing for an empty legend", (): void => {
    const image: IAutoMovieRasterImage = picture();
    assert.deepEqual(stampDrawLegend(image, [], 1), []);
    assert.ok(image.pixels.every((value: number, index: number): boolean => value === (index % 4 === 3 ? 255 : 200)));
  });
});
