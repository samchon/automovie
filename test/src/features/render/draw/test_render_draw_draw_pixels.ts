import { TestValidator } from "@nestia/e2e";

import { decodeDrawPixels } from "../../../../../packages/render/src/internal/raster-processing/decodeDrawPixels";
import { encodeDrawPixels } from "../../../../../packages/render/src/internal/raster-processing/encodeDrawPixels";

/**
 * `encodeDrawPixels` flips a drawn target to rows from the top, averages
 * supersampled blocks and writes base64; `decodeDrawPixels` reads it back.
 *
 * Scenarios:
 *
 * 1. A 2 by 2 target with the bottom row first is written top row first,
 *    preserving opaque pixels, recovering partial colour and clearing zero alpha.
 * 2. A 2 by 2 target of opaque red under factor 2 is one opaque red pixel.
 * 3. Half-covered black over a transparent block keeps its straight colour: two
 *    pixels of associated (0, 0, 0, 255) and two empty give alpha 128.
 * 4. Four supersampled blocks preserve channel order and distinguish rounded
 *    colour, clamped colour, zero alpha, and opaque averaging.
 * 5. A byte count that does not match the size, a factor that does not divide it,
 *    a decoded size that is not the asked one and a wrong byte count are
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Flips framebuffer rows, downsamples supersampled pixels and validates the encoded and decoded raster.
 * @evidence contracts/development/testing.md#behavioral-verification Calls pixel encoding and decoding with opaque, partially covered and zero-alpha pixels both with and without supersampling, and separate invalid inputs.
 * @evidence contracts/development/testing.md#independent-expectations Literal RGBA bytes pin row order, the rounded and clamped ratios of colour sums to alpha, and alpha averaged over each block. The invalid byte count, factor and size each identify a distinct refusal.
 */
export function test_render_draw_draw_pixels(): void {
  const flipped: string = encodeDrawPixels(
    Uint8Array.from([1, 2, 3, 255, 7, 8, 9, 0, 4, 5, 6, 255, 12, 32, 80, 64]),
    2,
    2,
    1,
  );
  const decoded = decodeDrawPixels(
    { pixels: flipped, width: 2, height: 2 },
    { width: 2, height: 2 },
  );
  TestValidator.equals(
    "flipped",
    [...decoded.pixels],
    [4, 5, 6, 255, 48, 128, 255, 64, 1, 2, 3, 255, 0, 0, 0, 0],
  );

  const red: Uint8Array = Uint8Array.from(
    new Array<number>(4).fill(0).flatMap((): number[] => [255, 0, 0, 255]),
  );
  TestValidator.equals(
    "averaged",
    [
      ...decodeDrawPixels(
        { pixels: encodeDrawPixels(red, 2, 2, 2), width: 1, height: 1 },
        { width: 1, height: 1 },
      ).pixels,
    ],
    [255, 0, 0, 255],
  );
  const half: Uint8Array = Uint8Array.from([
    0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  TestValidator.equals(
    "partial coverage",
    [
      ...decodeDrawPixels(
        { pixels: encodeDrawPixels(half, 2, 2, 2), width: 1, height: 1 },
        { width: 1, height: 1 },
      ).pixels,
    ],
    [0, 0, 0, 128],
  );

  const mixed: Uint8Array = Uint8Array.from([
    // Bottom two rows: zero alpha on the left and opaque on the right.
    255, 17, 80, 0, 1, 2, 3, 0, 1, 2, 3, 255, 10, 20, 30, 255,
    4, 5, 6, 0, 7, 8, 9, 0, 3, 6, 9, 255, 4, 8, 12, 255,
    // Top two rows: partial coverage on the left and clamping on the right.
    16, 8, 32, 64, 0, 16, 32, 64, 255, 0, 1, 2, 0, 7, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  TestValidator.equals(
    "mixed blocks",
    [
      ...decodeDrawPixels(
        { pixels: encodeDrawPixels(mixed, 4, 4, 2), width: 2, height: 2 },
        { width: 2, height: 2 },
      ).pixels,
    ],
    [32, 48, 128, 32, 255, 255, 128, 1, 0, 0, 0, 0, 5, 9, 14, 255],
  );

  TestValidator.error("byte count", (): void => {
    encodeDrawPixels(new Uint8Array(3), 1, 1, 1);
  });
  TestValidator.error("factor", (): void => {
    encodeDrawPixels(new Uint8Array(12), 3, 1, 2);
  });
  TestValidator.error("size", (): void => {
    decodeDrawPixels(
      { pixels: flipped, width: 2, height: 2 },
      { width: 1, height: 2 },
    );
  });
  TestValidator.error("decoded bytes", (): void => {
    decodeDrawPixels(
      { pixels: btoa("abc"), width: 1, height: 1 },
      { width: 1, height: 1 },
    );
  });
}
