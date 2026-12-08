import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("restores multi-row RGB scanlines across all five PNG filters", (): void => {
    // Raw 3-pixel RGB rows (stride = 9, step = 3):
    // Row 0 (Sub):     [10, 20, 30, 40, 50, 60, 70, 80, 90]
    // Row 1 (Average): [15, 25, 35, 55, 65, 75, 95, 105, 115]
    // Row 2 (Paeth):   [12, 22, 32, 52, 62, 72, 92, 102, 112]
    // Row 3 (Up):      [12, 22, 32, 60, 70, 80, 100, 110, 120]
    // Row 4 (None):    [1, 2, 3, 4, 5, 6, 7, 8, 9]
    const raw: readonly (readonly number[])[] = [
      [10, 20, 30, 40, 50, 60, 70, 80, 90],
      [15, 25, 35, 55, 65, 75, 95, 105, 115],
      [12, 22, 32, 52, 62, 72, 92, 102, 112],
      [12, 22, 32, 60, 70, 80, 100, 110, 120],
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    ];
    const filters: readonly number[] = [1, 3, 4, 2, 0];
    const filtered: number[] = [];
    for (let y: number = 0; y < raw.length; y++) {
      const filter: number = filters[y]!;
      filtered.push(filter);
      for (let x: number = 0; x < 9; x++) {
        const cur: number = raw[y]![x]!;
        const left: number = x >= 3 ? raw[y]![x - 3]! : 0;
        const up: number = y > 0 ? raw[y - 1]![x]! : 0;
        const corner: number = y > 0 && x >= 3 ? raw[y - 1]![x - 3]! : 0;
        let pred: number = 0;
        if (filter === 1) pred = left;
        else if (filter === 2) pred = up;
        else if (filter === 3) pred = Math.floor((left + up) / 2);
        else if (filter === 4) {
          const p: number = left + up - corner;
          const pa: number = Math.abs(p - left);
          const pb: number = Math.abs(p - up);
          const pc: number = Math.abs(p - corner);
          pred = pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
        }
        filtered.push((cur - pred) & 0xff);
      }
    }
    const expected: number[] = raw.flatMap((row: readonly number[], y: number): number[] => [
      filters[y]!,
      ...row,
    ]);
    assert.deepEqual(undone(filtered, 9, 3), expected);
  });

  test("refuses an unknown filter, naming its row, after undoing the rows above", (): void => {
    const rows: Uint8Array = Uint8Array.from([1, 4, 4, 5, 1, 1]);
    assert.throws((): void => unfilterPngScanlines(rows, 2, 1), { message: "PNG row 1 has an unknown filter 5" });
    assert.deepEqual([...rows], [1, 4, 8, 5, 1, 1]);
  });
});
