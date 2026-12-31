import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareRideReads } from "./prepareRideReads";

describe("the readings of a ride", (): void => {
  test("share each boundary between adjacent pieces", (): void => {
    for (const pieces of [8, 16]) {
      let reads = 0;
      const read = (second: number): Float64Array => {
        ++reads;
        return Float64Array.of(second);
      };
      // The first piece is read before the ride is cut: its begin, its end and its middle.
      const sample = prepareRideReads(read, [[0, read(0)], [1, read(1)], [0.5, read(0.5)]]);
      let last: Float64Array | null = null;
      for (let piece = 0; piece < pieces; ++piece) {
        const own = sample(piece, piece + 1);
        assert.deepEqual([own.first[0], own.last[0]], [piece, piece + 1]);
        if (last) assert.equal(own.first, last);
        if (piece > 0) assert.equal(own.middle()[0], piece + 0.5);
        last = own.last;
      }
      assert.equal(reads, 2 * pieces + 1);
    }
  });
});
