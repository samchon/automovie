import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { decodeQoiRgba } from "./decodeQoiRgba";
import { encodeQoiRgba } from "./encodeQoiRgba";

describe("encodeQoiRgba / decodeQoiRgba", (): void => {
  test("round-trips zero-alpha origin, wraparound diffs, luma, runs and alpha transitions bit-exactly", (): void => {
    const pixels: Uint8Array = Uint8Array.from([
      // Zero-initialized index collision check at pixel 0
      0, 0, 0, 0,
      // Identical run of 65 pixels (splits at max run 62)
      ...Array.from({ length: 65 * 4 }, (_, i): number => [12, 34, 56, 255][i % 4]!),
      // Wraparound diff (255 -> 0 and 0 -> 255)
      255, 0, 254, 255,
      0, 255, 255, 255,
      // Luma delta
      20, 15, 18, 255,
      // Alpha change + index hit
      20, 15, 18, 128,
      12, 34, 56, 255,
      20, 15, 18, 128,
      // Trailing identical run
      200, 100, 50, 255,
      200, 100, 50, 255,
    ]);
    const encoded: Uint8Array | null = encodeQoiRgba(pixels);
    assert.ok(encoded !== null, "compressible stream encodes");
    assert.ok(encoded.length < pixels.length, "encoded stream is smaller");
    const decoded: Uint8ClampedArray = decodeQoiRgba(encoded, pixels.length);
    assert.deepEqual([...decoded], [...pixels]);
  });

  test("round-trips a full 1280x720 shaded frame bit-exactly and compresses > 8x", (): void => {
    const width: number = 1280;
    const height: number = 720;
    const pixels: Uint8Array = new Uint8Array(width * height * 4);
    for (let y: number = 0; y < height; ++y)
      for (let x: number = 0; x < width; ++x) {
        const at: number = (y * width + x) * 4;
        const tile: number = ((x >> 5) + (y >> 5)) & 1;
        pixels[at] = (tile ? 30 + (x >> 3) : 140 + (y >> 3)) & 255;
        pixels[at + 1] = (tile ? 50 + (y >> 3) : 110 + (x >> 4)) & 255;
        pixels[at + 2] = (tile ? 90 : 180) & 255;
        pixels[at + 3] = 255;
      }
    const scratch: Uint8Array = new Uint8Array(pixels.length);
    const encoded: Uint8Array | null = encodeQoiRgba(pixels, scratch);
    assert.ok(encoded !== null);
    assert.ok(encoded.length * 8 < pixels.length);
    const decoded: Uint8ClampedArray = decodeQoiRgba(encoded, pixels.length);
    assert.equal(
      Buffer.compare(
        Buffer.from(decoded.buffer, decoded.byteOffset, decoded.byteLength),
        pixels,
      ),
      0,
    );
  });

  test("returns null without expanding incompressible tiny buffers", (): void => {
    const tiny: Uint8Array = Uint8Array.from([1, 2, 3, 4]);
    assert.equal(encodeQoiRgba(tiny), null);
  });
});
