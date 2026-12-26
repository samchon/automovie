import type { IAutoMovieRasterImage } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { decodeRoundPictures } from "./decodeRoundPictures";

/**
 * Two rounds that drew the same bytes hold one picture. It is decoded once and
 * stands on both sides. Files of the same length with one other byte are two
 * pictures, and a side without a file has none.
 */
test("decodes a picture that both rounds share once", async (): Promise<void> => {
  let decoded: number = 0;
  async function read(
    earlier: readonly number[] | null,
    current: readonly number[] | null,
  ): Promise<[number, boolean, ...(number | null)[]]> {
    decoded = 0;
    const pictures = await decodeRoundPictures(
      earlier && Uint8Array.from(earlier),
      current && Uint8Array.from(current),
      async (file): Promise<IAutoMovieRasterImage> => {
        ++decoded;
        return { width: file[0]!, height: 1, pixels: new Uint8ClampedArray(4 * file[0]!) };
      },
    );
    return [decoded, pictures[0] === pictures[1], ...pictures.map((picture) => picture && picture.width)];
  }
  assert.deepEqual(await read([3, 1], [3, 1]), [1, true, 3, 3]);
  assert.deepEqual(await read([3, 1], [3, 2]), [2, false, 3, 3]);
  assert.deepEqual(await read([3, 1], [3]), [2, false, 3, 3]);
  assert.deepEqual(await read([3], null), [1, false, 3, null]);
  assert.deepEqual(await read(null, [2]), [1, false, null, 2]);
  assert.deepEqual(await read(null, null), [0, true, null, null]);
});
