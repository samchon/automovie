import type { IAutoMovieRasterImage } from "@automovie/interface";
import { AutoMovieRenderPicture } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("raster fingerprint", () => {
  function pixel(alpha: number): IAutoMovieRasterImage {
    return { width: 1, height: 1, pixels: new Uint8ClampedArray([1, 2, 3, alpha]) };
  }

  test("hashes big-endian dimensions and RGB without alpha", () => {
    // SHA-256 of 00 00 00 01 00 00 00 01 01 02 03.
    const expected: string = "sha256:03cd6afa60741b58b94df3108da24f1819ae1a8e944df1af3961a9f7bcbeff2f";
    assert.equal(AutoMovieRenderPicture.hashRasterImage(pixel(255)), expected);
    assert.equal(AutoMovieRenderPicture.hashRasterImage(pixel(7)), expected);
  });

  test("refuses a raster whose dimensions disagree with the byte count", () => {
    assert.throws(
      () => AutoMovieRenderPicture.hashRasterImage({ ...pixel(255), width: 2 }),
      /Raster pixels do not match its size/u,
    );
  });
});
