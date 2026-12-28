import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import { decodeRasterPng } from "./decodeRasterPng";
import { encodeRasterPng } from "./encodeRasterPng";

/** Two pixels, the second half transparent. */
const PAIR: IAutoMovieRasterImage = {
  width: 2,
  height: 1,
  pixels: Uint8ClampedArray.from([1, 2, 3, 255, 4, 5, 6, 128]),
};

/** The big-endian 32-bit word at a byte offset. */
function word(bytes: Uint8Array, at: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(at);
}

/** The inflated data of the single IDAT chunk that follows the 25-byte signature and IHDR. */
async function inflated(file: Uint8Array): Promise<number[]> {
  const length: number = word(file, 33);
  const data: Uint8Array<ArrayBuffer> = Uint8Array.from(file.subarray(41, 41 + length));
  return [
    ...new Uint8Array(
      await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer(),
    ),
  ];
}

describe("encodeRasterPng", (): void => {
  test("writes the signature and an 8-bit RGB header, then unfiltered RGB rows", async (): Promise<void> => {
    const file: Uint8Array = await encodeRasterPng(PAIR);
    assert.deepEqual([...file.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.deepEqual(
      [word(file, 8), String.fromCharCode(...file.subarray(12, 16)), word(file, 16), word(file, 20), [...file.subarray(24, 29)]],
      [13, "IHDR", 2, 1, [8, 2, 0, 0, 0]],
    );
    assert.equal(String.fromCharCode(...file.subarray(37, 41)), "IDAT");
    assert.deepEqual(await inflated(file), [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual([...file.subarray(-12)], [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  });

  test("keeps alpha as colour type 6 when asked", async (): Promise<void> => {
    const file: Uint8Array = await encodeRasterPng(PAIR, { alpha: true });
    assert.equal(file[25], 6);
    assert.deepEqual(await inflated(file), [0, 1, 2, 3, 255, 4, 5, 6, 128]);
  });

  test("decodes back to the same pixels, alpha opaque without it", async (): Promise<void> => {
    assert.deepEqual([...(await decodeRasterPng(await encodeRasterPng(PAIR, { alpha: true }))).pixels], [...PAIR.pixels]);
    assert.deepEqual([...(await decodeRasterPng(await encodeRasterPng(PAIR))).pixels], [1, 2, 3, 255, 4, 5, 6, 255]);
  });

  test("refuses an empty size and pixels that do not match it", async (): Promise<void> => {
    await assert.rejects(encodeRasterPng({ width: 0, height: 1, pixels: new Uint8ClampedArray(0) }), /A PNG of 0x1 pixels cannot be written/);
    await assert.rejects(encodeRasterPng({ ...PAIR, width: 3 }), /Raster pixels do not match its size/);
  });

  test("uses injected host deflate, inflate and crc32 when supplied", async (): Promise<void> => {
    let deflateCalls: number = 0;
    let inflateCalls: number = 0;
    let crcCalls: number = 0;
    const host = {
      deflate: async (bytes: Uint8Array): Promise<Uint8Array> => {
        ++deflateCalls;
        return new Uint8Array(
          await new Response(
            new Blob([bytes.slice()]).stream().pipeThrough(new CompressionStream("deflate")),
          ).arrayBuffer(),
        );
      },
      inflate: async (bytes: Uint8Array): Promise<Uint8Array> => {
        ++inflateCalls;
        return new Uint8Array(
          await new Response(
            new Blob([bytes.slice()]).stream().pipeThrough(new DecompressionStream("deflate")),
          ).arrayBuffer(),
        );
      },
      crc32: (bytes: Uint8Array): number => {
        ++crcCalls;
        // Delegate to PNG standard CRC-32 via an already-validated polynomial.
        let crc: number = 0xffffffff;
        for (let i: number = 0; i < bytes.length; ++i) {
          crc ^= bytes[i]!;
          for (let b: number = 0; b < 8; ++b)
            crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
        }
        return (crc ^ 0xffffffff) >>> 0;
      },
    };
    const encoded: Uint8Array = await encodeRasterPng(PAIR, { alpha: true, host });
    assert.equal(deflateCalls, 1);
    assert.equal(crcCalls, 3); // IHDR, IDAT, IEND
    const decoded = await decodeRasterPng(encoded, host);
    assert.equal(inflateCalls, 1);
    assert.equal(crcCalls, 6);
    assert.deepEqual([...decoded.pixels], [...PAIR.pixels]);
  });
});
