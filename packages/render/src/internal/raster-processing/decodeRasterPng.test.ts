import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import { crcPngChunk } from "./crcPngChunk";
import { decodeRasterPng } from "./decodeRasterPng";

interface IHeader {
  width: number;
  height: number;
  depth: number;
  colour: number;
  interlace?: number;
}

/** Deflate bytes as a zlib stream. */
async function deflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer(),
  );
}

/** One chunk: length, type, data and the CRC of type and data. */
function chunk(type: string, data: Uint8Array): number[] {
  const typed: number[] = [...type].map((character: string): number => character.charCodeAt(0));
  const crc: number = crcPngChunk(Uint8Array.from([...typed, ...data]));
  const word: (value: number) => number[] = (value: number): number[] => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
  return [...word(data.length), ...typed, ...data, ...word(crc)];
}

/** A PNG of the header, an optional palette and the filtered rows. */
async function png(header: IHeader, rows: number[], palette?: number[]): Promise<Uint8Array> {
  const { width, height, depth, colour, interlace = 0 } = header;
  const ihdr: number[] = [
    (width >>> 24) & 255, (width >>> 16) & 255, (width >>> 8) & 255, width & 255,
    (height >>> 24) & 255, (height >>> 16) & 255, (height >>> 8) & 255, height & 255,
    depth, colour, 0, 0, interlace,
  ];
  return Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk("IHDR", Uint8Array.from(ihdr)),
    ...(palette === undefined ? [] : chunk("PLTE", Uint8Array.from(palette))),
    ...chunk("IDAT", await deflate(Uint8Array.from(rows))),
    ...chunk("IEND", new Uint8Array(0)),
  ]);
}

function rgba(image: IAutoMovieRasterImage): number[] {
  return [...image.pixels];
}

describe("decodeRasterPng", (): void => {
  test("reads RGB with opaque alpha and RGBA as stored", async (): Promise<void> => {
    const rgb: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 2, height: 1, depth: 8, colour: 2 }, [0, 1, 2, 3, 4, 5, 6]));
    assert.deepEqual([rgb.width, rgb.height, rgba(rgb)], [2, 1, [1, 2, 3, 255, 4, 5, 6, 255]]);
    const alpha: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 6 }, [0, 9, 8, 7, 6]));
    assert.deepEqual(rgba(alpha), [9, 8, 7, 6]);
  });

  test("spreads grey, keeps a 16-bit sample's high byte and scales a 1-bit sample to the full byte", async (): Promise<void> => {
    const grey: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 0 }, [0, 77]));
    assert.deepEqual(rgba(grey), [77, 77, 77, 255]);
    const deep: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 1, height: 1, depth: 16, colour: 4 }, [0, 0x12, 0x34, 0xab, 0xcd]));
    assert.deepEqual(rgba(deep), [0x12, 0x12, 0x12, 0xab]);
    // 0b10100000: pixels 1, 0, 1.
    const bits: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 3, height: 1, depth: 1, colour: 0 }, [0, 0b10100000]));
    assert.deepEqual(rgba(bits), [255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255]);
  });

  test("looks a palette index up in PLTE", async (): Promise<void> => {
    const indexed: IAutoMovieRasterImage = await decodeRasterPng(
      await png({ width: 2, height: 1, depth: 8, colour: 3 }, [0, 1, 0], [10, 20, 30, 40, 50, 60]),
    );
    assert.deepEqual(rgba(indexed), [40, 50, 60, 255, 10, 20, 30, 255]);
  });

  test("puts the seven passes of an interlaced file in their places", async (): Promise<void> => {
    // A 3 × 3 grey file: pass 1 holds (0, 0), pass 4 (2, 0), pass 5 (0, 2)
    // and (2, 2), pass 6 the odd columns of the even rows, pass 7 the odd row.
    const passes: [number, number][][] = [
      [[0, 0]], [[2, 0]], [[0, 2], [2, 2]], [[1, 0]], [[1, 2]], [[0, 1], [1, 1], [2, 1]],
    ];
    const image: IAutoMovieRasterImage = await decodeRasterPng(await png(
      { width: 3, height: 3, depth: 8, colour: 0, interlace: 1 },
      passes.flatMap((row): number[] => [0, ...row.map(([x, y]): number => 10 * y + x + 1)]),
    ));
    assert.deepEqual(rgba(image).filter((_: number, i: number): boolean => i % 4 === 0), [1, 2, 3, 11, 12, 13, 21, 22, 23]);
  });

  test("inflates the concatenation of every IDAT chunk", async (): Promise<void> => {
    const whole: Uint8Array = await png({ width: 2, height: 1, depth: 8, colour: 2 }, [0, 1, 2, 3, 4, 5, 6]);
    // Re-cut the one IDAT payload into two chunks at an arbitrary byte.
    const at: number = 8 + 25;
    const length: number = new DataView(whole.buffer).getUint32(at);
    const data: Uint8Array = whole.subarray(at + 8, at + 8 + length);
    const split: Uint8Array = Uint8Array.from([
      ...whole.subarray(0, at),
      ...chunk("IDAT", data.subarray(0, 3)),
      ...chunk("IDAT", data.subarray(3)),
      ...whole.subarray(at + 12 + length),
    ]);
    assert.deepEqual(rgba(await decodeRasterPng(split)), [1, 2, 3, 255, 4, 5, 6, 255]);
  });

  test("undoes the sub, up, average and Paeth row filters", async (): Promise<void> => {
    // Grey 2 × 2: row 0 sub-filtered [10, +5] is [10, 15]; row 1 up-filtered
    // [+1, +2] is [11, 17]. Then average and Paeth over the same first row.
    const up: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 2, height: 2, depth: 8, colour: 0 }, [1, 10, 5, 2, 1, 2]));
    assert.deepEqual(rgba(up).filter((_: number, i: number): boolean => i % 4 === 0), [10, 15, 11, 17]);
    // Average: floor((left + up) / 2); [10, 15] then [5 + 5, 2 + floor((10 + 15) / 2)] = [10, 14].
    const average: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 2, height: 2, depth: 8, colour: 0 }, [1, 10, 5, 3, 5, 2]));
    assert.deepEqual(rgba(average).filter((_: number, i: number): boolean => i % 4 === 0), [10, 15, 10, 14]);
    // Paeth of left 0, up 10, corner 0 (p = 10) picks up: 10 + 1; of left 11,
    // up 15, corner 10 (p = 16) picks up again, nearest at 1: 15 + 1.
    const paeth: IAutoMovieRasterImage = await decodeRasterPng(await png({ width: 2, height: 2, depth: 8, colour: 0 }, [1, 10, 5, 4, 1, 1]));
    assert.deepEqual(rgba(paeth).filter((_: number, i: number): boolean => i % 4 === 0), [10, 15, 11, 16]);
  });

  test("refuses what it cannot read, naming the reason", async (): Promise<void> => {
    await assert.rejects(decodeRasterPng(Uint8Array.from([1, 2, 3])), /not a PNG file/);
    const good: Uint8Array = await png({ width: 1, height: 1, depth: 8, colour: 0 }, [0, 1]);
    const corrupt: Uint8Array = Uint8Array.from(good);
    corrupt[17] = (corrupt[17] ?? 0) ^ 1;
    await assert.rejects(decodeRasterPng(corrupt), /The PNG chunk IHDR fails its CRC/);
    // IEND's CRC cut short, and three bytes where IEND should start.
    await assert.rejects(decodeRasterPng(good.subarray(0, good.length - 2)), /^Error: A PNG chunk is truncated$/);
    await assert.rejects(decodeRasterPng(good.subarray(0, good.length - 9)), /^Error: A PNG chunk is truncated$/);
    await assert.rejects(decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 0, interlace: 2 }, [0, 1])), /interlace method is unknown/);
    await assert.rejects(decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 5 }, [0, 1])), /colour type 5 is unknown/);
    await assert.rejects(decodeRasterPng(await png({ width: 1, height: 1, depth: 4, colour: 2 }, [0, 1])), /colour type 2 has no bit depth 4/);
    await assert.rejects(decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 3 }, [0, 0])), /no valid PLTE chunk/);
    await assert.rejects(decodeRasterPng(await png({ width: 2, height: 1, depth: 8, colour: 0 }, [0, 1])), /holds 2 bytes where its header asks for 3/);
    await assert.rejects(decodeRasterPng(await png({ width: 1, height: 1, depth: 8, colour: 0 }, [7, 1])), /unknown filter 7/);
  });
});
