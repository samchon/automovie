import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { decodeDrawPixels } from "./decodeDrawPixels";

describe("draw pixel decoding", () => {
  test("packs the transmitted bytes into a raster without transforming RGBA", () => {
    const pixels: readonly number[] = [32, 48, 128, 32, 255, 0, 7, 0];
    const expected: IAutoMovieRasterImage = {
      width: 2, height: 1, pixels: new Uint8ClampedArray(pixels),
    };
    assert.deepEqual(
      decodeDrawPixels({ width: 2, height: 1, pixels: btoa(String.fromCharCode(...pixels)) }, { width: 2, height: 1 }),
      expected,
    );
  });

  test("refuses a raster size mismatch and a short payload", () => {
    assert.throws(
      () => decodeDrawPixels({ width: 1, height: 1, pixels: btoa("abcd") }, { width: 2, height: 1 }),
      /1x1 pixels where 2x1 were asked/u,
    );
    assert.throws(
      () => decodeDrawPixels({ width: 1, height: 1, pixels: btoa("abc") }, { width: 1, height: 1 }),
      /3 bytes.*RGBA picture of 4/u,
    );
  });
});
