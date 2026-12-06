import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fillRasterRectangle } from "./fillRasterRectangle";

describe("fillRasterRectangle", (): void => {
  const blank = (): IAutoMovieRasterImage => ({
    width: 3,
    height: 2,
    pixels: new Uint8ClampedArray(3 * 2 * 4),
  });

  test("paints an inner rectangle opaque and leaves the rest", (): void => {
    const raster: IAutoMovieRasterImage = blank();
    fillRasterRectangle(raster, 1, 0, 2, 1, [10, 20, 30]);
    assert.deepEqual(
      [...raster.pixels],
      [
        0, 0, 0, 0, 10, 20, 30, 255, 10, 20, 30, 255,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ],
    );
  });

  test("clips a rectangle reaching past every edge", (): void => {
    const raster: IAutoMovieRasterImage = blank();
    // Columns -1..1 and rows 1..5 keep only columns 0 and 1 of row 1.
    fillRasterRectangle(raster, -1, 1, 3, 5, [7, 8, 9]);
    assert.deepEqual(
      [...raster.pixels],
      [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        7, 8, 9, 255, 7, 8, 9, 255, 0, 0, 0, 0,
      ],
    );
  });

  test("paints nothing for a rectangle wholly outside the frame", (): void => {
    const raster: IAutoMovieRasterImage = blank();
    fillRasterRectangle(raster, 3, 0, 2, 2, [1, 2, 3]);
    fillRasterRectangle(raster, 0, -2, 3, 2, [1, 2, 3]);
    assert.deepEqual([...raster.pixels], new Array(24).fill(0));
  });
});
