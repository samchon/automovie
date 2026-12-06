import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPngChunk } from "./IPngChunk";
import type { IPngChunkWalk } from "./IPngChunkWalk";
import { walkPngChunks } from "./walkPngChunks";

const SIGNATURE: number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** A big-endian 32-bit word. */
function word(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

/** A chunk's type as bytes. */
function typed(type: string): number[] {
  return [...type].map((character: string): number => character.charCodeAt(0));
}

/** One chunk with an arbitrary stored CRC; the walk never checks it. */
function chunk(type: string, data: number[], crc: number): number[] {
  return [...word(data.length), ...typed(type), ...data, ...word(crc)];
}

type IRow = [type: string, length: number, data: number[], checked: number[], crc: number | null];

/** The walk's chunks as plain rows. */
function rows(walk: IPngChunkWalk): IRow[] {
  return walk.chunks.map(({ type, length, data, checked, crc }: IPngChunk): IRow => [type, length, [...data], [...checked], crc]);
}

describe("walkPngChunks", (): void => {
  test("reads every chunk after the signature through IEND, ignoring bytes after it", (): void => {
    const walk: IPngChunkWalk = walkPngChunks(
      Uint8Array.from([...SIGNATURE, ...chunk("IHDR", [1, 2], 0x01020304), ...chunk("IDAT", [9], 0xa0b0c0d0), ...chunk("IEND", [], 7), 0xff, 0xff]),
    );
    assert.deepEqual(rows(walk), [
      ["IHDR", 2, [1, 2], [...typed("IHDR"), 1, 2], 0x01020304],
      ["IDAT", 1, [9], [...typed("IDAT"), 9], 0xa0b0c0d0],
      ["IEND", 0, [], typed("IEND"), 7],
    ]);
    assert.equal(walk.rest, 0);
  });

  test("reads chunks at a view's own offset into its buffer", (): void => {
    const file: number[] = [...SIGNATURE, ...chunk("IEND", [], 3)];
    const padded: Uint8Array = Uint8Array.from([5, 5, 5, ...file]).subarray(3);
    assert.deepEqual(rows(walkPngChunks(padded)), [["IEND", 0, [], typed("IEND"), 3]]);
  });

  test("stops at a chunk the file cuts, reporting the data present and no CRC", (): void => {
    const inside: IPngChunkWalk = walkPngChunks(Uint8Array.from([...SIGNATURE, ...word(4), ...typed("IDAT"), 1, 2]));
    assert.deepEqual(rows(inside), [["IDAT", 4, [1, 2], [...typed("IDAT"), 1, 2], null]]);
    // The data is whole but the CRC is cut short.
    const before: IPngChunkWalk = walkPngChunks(Uint8Array.from([...SIGNATURE, ...word(1), ...typed("IDAT"), 1, 0, 0]));
    assert.deepEqual(rows(before), [["IDAT", 1, [1], [...typed("IDAT"), 1], null]]);
    assert.deepEqual([inside.rest, before.rest], [0, 0]);
  });

  test("counts the bytes after the last chunk too few for another chunk's length and type", (): void => {
    const walk: IPngChunkWalk = walkPngChunks(Uint8Array.from([...SIGNATURE, ...chunk("IDAT", [1], 0), 0, 0, 0, 0, 0]));
    assert.deepEqual([walk.chunks.length, walk.rest], [1, 5]);
    assert.deepEqual(walkPngChunks(Uint8Array.from(SIGNATURE)), { chunks: [], rest: 0 });
  });
});
