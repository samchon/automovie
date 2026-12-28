import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRasterImage } from "@automovie/interface";

import { hashRasterImage } from "./hashRasterImage";

function raster(width: number, height: number, pixels: number[]): IAutoMovieRasterImage {
  return { width, height, pixels: Uint8ClampedArray.from(pixels) };
}

describe("hashRasterImage", (): void => {
  test("digests the big-endian size followed by the colour bytes without alpha", (): void => {
    const expected: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
      Uint8Array.from([0, 0, 0, 2, 0, 0, 0, 1, 1, 2, 3, 5, 6, 7]),
    );
    assert.equal(hashRasterImage(raster(2, 1, [1, 2, 3, 4, 5, 6, 7, 8])), expected);
  });

  test("ignores alpha and tells apart the same bytes in another shape", (): void => {
    const pixels: number[] = [1, 2, 3, 4, 5, 6, 7, 8];
    assert.equal(hashRasterImage(raster(2, 1, pixels)), hashRasterImage(raster(2, 1, [1, 2, 3, 0, 5, 6, 7, 0])));
    assert.notEqual(hashRasterImage(raster(2, 1, pixels)), hashRasterImage(raster(1, 2, pixels)));
  });

  test("matches pure-JS SHA-256 across multi-chunk streaming boundaries", (): void => {
    // 200x100 = 20,000 pixels crosses the 16,384-pixel streaming chunk boundary.
    const width: number = 200;
    const height: number = 100;
    const count: number = width * height;
    const pixels: Uint8ClampedArray = new Uint8ClampedArray(count * 4);
    const raw: Uint8Array = new Uint8Array(8 + count * 3);
    const header: DataView = new DataView(raw.buffer);
    header.setUint32(0, width);
    header.setUint32(4, height);
    for (let i: number = 0; i < count; i++) {
      const r: number = (i * 13) & 255;
      const g: number = (i * 29 + 7) & 255;
      const b: number = (i * 47 + 19) & 255;
      pixels[i * 4] = r;
      pixels[i * 4 + 1] = g;
      pixels[i * 4 + 2] = b;
      pixels[i * 4 + 3] = i & 255;
      raw[8 + i * 3] = r;
      raw[8 + i * 3 + 1] = g;
      raw[8 + i * 3 + 2] = b;
    }
    assert.equal(
      hashRasterImage({ width, height, pixels }),
      AutoMovieGeometryPicture.digestAutoMovieBytes(raw),
    );
  });

  test("refuses pixels that do not match the size", (): void => {
    assert.throws(() => hashRasterImage(raster(2, 1, [1, 2, 3, 4])), /^Error: Raster pixels do not match its size$/);
  });

  test("delegates hashing to an injected host digest when supplied", (): void => {
    let seen: Uint8Array | undefined;
    const digest: string = hashRasterImage(raster(2, 1, [1, 2, 3, 4, 5, 6, 7, 8]), {
      digestSha256: (bytes: Uint8Array): string => {
        seen = bytes.slice();
        return "0".repeat(64);
      },
    });
    assert.equal(digest, `sha256:${"0".repeat(64)}`);
    assert.deepEqual([...(seen ?? [])], [0, 0, 0, 2, 0, 0, 0, 1, 1, 2, 3, 5, 6, 7]);
  });
});
