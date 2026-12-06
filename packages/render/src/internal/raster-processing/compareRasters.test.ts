import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareRasters } from "./compareRasters";

function raster(width: number, height: number, pixels: number[]): IAutoMovieRasterImage {
  return { width, height, pixels: Uint8ClampedArray.from(pixels) };
}

const BEFORE: IAutoMovieRasterImage = raster(2, 2, [100, 50, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255]);
const AFTER: IAutoMovieRasterImage = raster(2, 2, [100, 50, 0, 255, 10, 0, 0, 255, 0, 0, 0, 0, 0, 3, 0, 255]);

describe("compareRasters", (): void => {
  test("marks every pixel whose largest channel difference exceeds the tolerance and boxes them", (): void => {
    const result = compareRasters(BEFORE, AFTER);
    assert.equal(result.changed, 2);
    assert.equal(result.ratio, 0.5);
    assert.equal(result.maximum, 10);
    assert.deepEqual(result.bounds, { left: 1, top: 0, right: 1, bottom: 1 });
    assert.deepEqual(
      [...result.image.pixels],
      [29, 29, 29, 255, 255, 0, 255, 255, 0, 0, 0, 255, 255, 0, 255, 255],
    );
  });

  test("keeps a difference within the tolerance as dimmed luma of the newer picture", (): void => {
    const result = compareRasters(BEFORE, AFTER, 3);
    assert.equal(result.changed, 1);
    assert.deepEqual(result.bounds, { left: 1, top: 0, right: 1, bottom: 0 });
    assert.deepEqual([...result.image.pixels.subarray(12)], [1, 1, 1, 255]);
  });

  test("reports no box but the largest difference when nothing exceeds the tolerance", (): void => {
    const result = compareRasters(BEFORE, AFTER, 10);
    assert.equal(result.changed, 0);
    assert.equal(result.bounds, null);
    assert.equal(result.maximum, 10);
  });

  test("ignores alpha", (): void => {
    assert.equal(compareRasters(raster(1, 1, [5, 5, 5, 0]), raster(1, 1, [5, 5, 5, 255])).changed, 0);
  });

  test("refuses rasters of different sizes, pixels that do not match the size, and a negative tolerance", (): void => {
    assert.throws(
      () => compareRasters(raster(1, 2, [0, 0, 0, 0, 0, 0, 0, 0]), raster(2, 1, [0, 0, 0, 0, 0, 0, 0, 0])),
      /^Error: Compared rasters differ in size: 1x2 against 2x1$/,
    );
    assert.throws(() => compareRasters(raster(1, 1, [0, 0, 0]), raster(1, 1, [0, 0, 0, 0])), /^Error: Raster pixels do not match its size$/);
    assert.throws(() => compareRasters(BEFORE, AFTER, -1), /^Error: Comparison tolerance must be a non-negative number$/);
  });
});
