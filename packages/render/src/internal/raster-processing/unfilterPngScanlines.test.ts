import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unfilterPngScanlines } from "./unfilterPngScanlines";

/** The rows after undoing their filters, filter bytes kept in place. */
function undone(rows: number[], stride: number, step: number): number[] {
  const bytes: Uint8Array = Uint8Array.from(rows);
  unfilterPngScanlines(bytes, stride, step);
  return [...bytes];
}

describe("unfilterPngScanlines", (): void => {
  test("adds each filter's prediction to the stored bytes, keeping the filter bytes", (): void => {
    // Two grey rows of two bytes. Row 0 sub [10, +5] is [10, 15] under every case.
    // Up [+1, +2] over [10, 15] is [11, 17].
    assert.deepEqual(undone([1, 10, 5, 2, 1, 2], 2, 1), [1, 10, 15, 2, 11, 17]);
    // Average: [5 + floor((0 + 10) / 2), 2 + floor((10 + 15) / 2)] is [10, 14].
    assert.deepEqual(undone([1, 10, 5, 3, 5, 2], 2, 1), [1, 10, 15, 3, 10, 14]);
    // Paeth: [1 + up 10, 1 + up 15] since the estimates 10 and 16 lie nearest up.
    assert.deepEqual(undone([1, 10, 5, 4, 1, 1], 2, 1), [1, 10, 15, 4, 11, 16]);
    // None leaves the bytes.
    assert.deepEqual(undone([0, 7, 8], 2, 1), [0, 7, 8]);
  });

  test("reads zero above the first row and left of the first pixel", (): void => {
    assert.deepEqual(undone([2, 5, 6], 2, 1), [2, 5, 6]);
    assert.deepEqual(undone([3, 8, 6], 2, 1), [3, 8, 10]);
    // Paeth's first byte predicts 0 and its second predicts left 5.
    assert.deepEqual(undone([4, 5, 6], 2, 1), [4, 5, 11]);
  });

  test("takes the left neighbour a whole pixel back, and wraps each sum to a byte", (): void => {
    // RGB: each channel adds the same channel of the pixel before.
    assert.deepEqual(undone([1, 1, 2, 3, 10, 20, 30], 6, 3), [1, 1, 2, 3, 11, 22, 33]);
    assert.deepEqual(undone([1, 200, 100], 2, 1), [1, 200, 44]);
  });

  test("refuses an unknown filter, naming its row, after undoing the rows above", (): void => {
    const rows: Uint8Array = Uint8Array.from([1, 4, 4, 5, 1, 1]);
    assert.throws((): void => unfilterPngScanlines(rows, 2, 1), { message: "PNG row 1 has an unknown filter 5" });
    assert.deepEqual([...rows], [1, 4, 8, 5, 1, 1]);
  });
});
