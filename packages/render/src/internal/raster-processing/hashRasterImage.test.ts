import { AutoMovieEnginePicture } from "@automovie/engine";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hashRasterImage } from "./hashRasterImage";

function raster(width: number, height: number, pixels: number[]): IAutoMovieRasterImage {
  return { width, height, pixels: Uint8ClampedArray.from(pixels) };
}

describe("hashRasterImage", (): void => {
  test("digests the big-endian size followed by the colour bytes without alpha", (): void => {
    const expected: string = AutoMovieEnginePicture.digestAutoMovieBytes(
      Uint8Array.from([0, 0, 0, 2, 0, 0, 0, 1, 1, 2, 3, 5, 6, 7]),
    );
    assert.equal(hashRasterImage(raster(2, 1, [1, 2, 3, 4, 5, 6, 7, 8])), expected);
  });

  test("ignores alpha and tells apart the same bytes in another shape", (): void => {
    const pixels: number[] = [1, 2, 3, 4, 5, 6, 7, 8];
    assert.equal(hashRasterImage(raster(2, 1, pixels)), hashRasterImage(raster(2, 1, [1, 2, 3, 0, 5, 6, 7, 0])));
    assert.notEqual(hashRasterImage(raster(2, 1, pixels)), hashRasterImage(raster(1, 2, pixels)));
  });

  test("refuses pixels that do not match the size", (): void => {
    assert.throws(() => hashRasterImage(raster(2, 1, [1, 2, 3, 4])), /^Error: Raster pixels do not match its size$/);
  });
});
