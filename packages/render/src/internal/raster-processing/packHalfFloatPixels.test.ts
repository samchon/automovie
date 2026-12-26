import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { decodePng } from "./decodePng";
import { encodeDeepPng } from "./encodeDeepPng";
import { hashRasterImage } from "./hashRasterImage";
import { packHalfFloatPixels } from "./packHalfFloatPixels";
import { packSrgbBytesToDeep } from "./packSrgbBytesToDeep";
import { readPngHighRange } from "./readPngHighRange";

function halvesOf(values: readonly number[]): Uint16Array {
  return Uint16Array.from(values, (value: number): number =>
    THREE.DataUtils.toHalfFloat(value),
  );
}

function readU16LE(bytes: Uint8Array, index: number): number {
  return bytes[2 * index]! | (bytes[2 * index + 1]! << 8);
}

describe("packHalfFloatPixels and encodeDeepPng", (): void => {
  test("preserves light above white in 16-bit PQ and distinguishes finer steps than 8 bits", (): void => {
    // 2x1 pixels: diffuse white (1.0 = 203 cd/m2) and bright specular (5.0 = 1015 cd/m2).
    const input: Uint16Array = halvesOf([1, 1, 1, 1, 5, 5, 5, 1]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 1, 1, "pq", false);
    assert.equal(packed.length, 2 * 1 * 8);
    const whiteCode: number = readU16LE(packed, 0);
    const highlightCode: number = readU16LE(packed, 4);
    const expectedWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    const expectedHighlight: number = Math.round(
      PQ.encode(5 * SCREEN_VIEW.white) * 65_535,
    );
    assert.ok(Math.abs(whiteCode - expectedWhite) <= 1, `${whiteCode} vs ${expectedWhite}`);
    assert.ok(
      Math.abs(highlightCode - expectedHighlight) <= 2,
      `${highlightCode} vs ${expectedHighlight}`,
    );
    assert.ok(highlightCode > whiteCode, "highlight above white must exceed diffuse white");

    // Two nearby linear values that would collapse in 8-bit stay distinct in 16-bit.
    const fine: Uint8Array = packHalfFloatPixels(
      halvesOf([0.5, 0.5, 0.5, 1, 0.502, 0.502, 0.502, 1]),
      2,
      1,
      1,
      "pq",
      false,
    );
    assert.notEqual(readU16LE(fine, 0), readU16LE(fine, 4));
  });

  test("quantizes each value of a picture once, with the code of its formula", (): void => {
    const encode = vi.spyOn(PQ, "encode");
    try {
      const pixel: readonly number[] = [0.25, 1, 5, 0.5];
      const codes: Int32Array = new Int32Array(65_536).fill(-1);
      const pack = (): Uint8Array =>
        packHalfFloatPixels(
          halvesOf([...pixel, ...pixel, ...pixel]),
          3,
          1,
          1,
          "pq",
          false,
          undefined,
          false,
          codes,
        );
      const packed: Uint8Array = pack();
      assert.equal(encode.mock.calls.length, 3);
      // A second picture of the same light asks for no code again.
      assert.deepEqual(pack(), packed);
      assert.equal(encode.mock.calls.length, 3);
      const code = (light: number): number =>
        Math.round(PQ.encode(light * SCREEN_VIEW.white) * 65_535);
      const expected: readonly number[] = [code(0.25), code(1), code(5), 32_768];
      for (let at: number = 0; at < 12; ++at)
        assert.equal(readU16LE(packed, at), expected[at % 4], `${at}`);

      encode.mockClear();
      packSrgbBytesToDeep(new Uint8Array(4 * 1_000).fill(200), "pq");
      assert.ok(encode.mock.calls.length <= 256, `${encode.mock.calls.length}`);
    } finally {
      encode.mockRestore();
    }
  });

  test("preserves light above white in 16-bit HLG with BT.2408 reference white at 75 percent", (): void => {
    const peakRatio: number = SCREEN_VIEW.peak / SCREEN_VIEW.white;
    const input: Uint16Array = halvesOf([1, 1, 1, 1, peakRatio, peakRatio, peakRatio, 1]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 1, 1, "hlg", false);
    const whiteCode: number = readU16LE(packed, 0);
    const peakCode: number = readU16LE(packed, 4);
    assert.ok(Math.abs(whiteCode / 65_535 - 0.75) < 0.002, `${whiteCode / 65_535}`);
    assert.ok(peakCode >= 65_500, `${peakCode}`);
    assert.ok(peakCode > whiteCode);
  });

  test("averages 2x2 half-float blocks, flips top-down and writes 16-bit PNGs with cICP", async (): Promise<void> => {
    // 2x2 block: bottom row (y=0) is 0.0, top row (y=1) is 2.0 -> mean 1.0.
    const input: Uint16Array = halvesOf([
      0, 0, 0, 1, 0, 0, 0, 1,
      2, 2, 2, 1, 2, 2, 2, 1,
    ]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 2, 2, "pq", true);
    assert.equal(packed.length, 8);
    const meanCode: number = readU16LE(packed, 0);
    const expectedWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    assert.ok(Math.abs(meanCode - expectedWhite) <= 1, `${meanCode} vs ${expectedWhite}`);

    const raster = {
      width: 1,
      height: 1,
      pixels: new Uint8ClampedArray(packed.buffer, packed.byteOffset, packed.byteLength),
    };
    assert.match(hashRasterImage(raster), /^sha256:[0-9a-f]{64}$/u);
    const pngBytes: Uint8Array = await encodeDeepPng(raster, "pq");
    assert.deepEqual(readPngHighRange(pngBytes), { transfer: "pq", primaries: "bt709" });
    const decoded = await decodePng(pngBytes, { checksums: true, transparency: false });
    assert.ok(decoded.data instanceof Uint16Array);
    assert.equal(decoded.data[0], meanCode);

    // Transparent 16-bit RGBA PNG keeps alpha (colour type 6).
    const rgbaPng: Uint8Array = await encodeDeepPng(raster, "pq", { alpha: true });
    const decodedAlpha = await decodePng(rgbaPng, { checksums: true, transparency: true });
    assert.ok(decodedAlpha.data instanceof Uint16Array);
    assert.equal(decodedAlpha.data[0], meanCode);
    assert.equal(decodedAlpha.data[3], 65_535);
  });

  test("converts 8-bit sRGB composited/filler bytes into matching PQ/HLG transfer codes instead of raw widening", (): void => {
    // sRGB diffuse white (255, 255, 255, 128) must map to 203 cd/m2 in PQ and 75% in HLG, never peak 65535.
    const white8: Uint8Array = Uint8Array.from([255, 255, 255, 128]);
    const pqBytes: Uint8Array = packSrgbBytesToDeep(white8, "pq");
    const expectedPqWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    assert.equal(readU16LE(pqBytes, 0), expectedPqWhite);
    assert.equal(readU16LE(pqBytes, 3), Math.round((128 / 255) * 65_535));

    const hlgBytes: Uint8Array = packSrgbBytesToDeep(white8, "hlg");
    assert.ok(Math.abs(readU16LE(hlgBytes, 0) / 65_535 - 0.75) < 0.002);

    const srgbBytes: Uint8Array = packSrgbBytesToDeep(white8, "srgb");
    assert.equal(readU16LE(srgbBytes, 0), 65_535);
    assert.equal(readU16LE(srgbBytes, 3), 128 * 257);

    // Premultiplied sRGB half-float input unpremultiplies cleanly to straight alpha.
    const premul: Uint8Array = packHalfFloatPixels(
      halvesOf([0.25, 0.5, 0.0, 0.5]),
      1,
      1,
      1,
      "srgb",
      false,
      undefined,
      true,
    );
    assert.ok(Math.abs(readU16LE(premul, 0) / 65_535 - 0.5) < 0.002);
    assert.equal(readU16LE(premul, 1), 65_535);
    assert.ok(Math.abs(readU16LE(premul, 3) / 65_535 - 0.5) < 0.002);
  });

  test("matches CPU factor-2 flipY packing bit-for-bit on GPU-downsampled factor-1 top-down inputs", (): void => {
    // 2x2 bottom-up block: bottom row (y=0) is [0.25, 0.5, 1.0, 1.0], top row (y=1) is [1.75, 3.5, 5.0, 1.0].
    // Exact mean is [1.0, 2.0, 3.0, 1.0].
    const superSampled: Uint16Array = halvesOf([
      0.25, 0.5, 1.0, 1.0, 0.25, 0.5, 1.0, 1.0,
      1.75, 3.5, 5.0, 1.0, 1.75, 3.5, 5.0, 1.0,
    ]);
    const gpuDownsampled: Uint16Array = halvesOf([1.0, 2.0, 3.0, 1.0]);
    for (const encoding of ["pq", "hlg", "srgb"] as const) {
      const cpuPacked: Uint8Array = packHalfFloatPixels(
        superSampled,
        2,
        2,
        2,
        encoding,
        true,
      );
      const fastPacked: Uint8Array = packHalfFloatPixels(
        gpuDownsampled,
        1,
        1,
        1,
        encoding,
        false,
      );
      assert.deepEqual(fastPacked, cpuPacked, encoding);
    }
  });
});
