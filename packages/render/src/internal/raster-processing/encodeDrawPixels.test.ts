import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { encodeDrawPixels } from "./encodeDrawPixels";

describe("draw pixel encoding", () => {
  test("flips native rows and writes straight RGBA", () => {
    const native: Uint8Array = new Uint8Array([
      1, 2, 3, 255, 7, 8, 9, 0,
      4, 5, 6, 255, 12, 32, 80, 64,
    ]);
    const straight: readonly number[] = [
      4, 5, 6, 255, 48, 128, 255, 64,
      1, 2, 3, 255, 0, 0, 0, 0,
    ];
    assert.equal(encodeDrawPixels(native, 2, 2, 1), btoa(String.fromCharCode(...straight)));
  });

  test("averages opaque and partly covered sample blocks", () => {
    const sizes: readonly [readonly number[], readonly number[]][] = [
      [
        [255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255],
        [255, 0, 0, 255],
      ],
      [
        [0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 128],
      ],
    ];
    for (const [samples, pixel] of sizes)
      assert.equal(
        encodeDrawPixels(new Uint8Array(samples), 2, 2, 2),
        btoa(String.fromCharCode(...pixel)),
      );
  });

  test("reduces mixed blocks in raster order and clamps unpremultiplied color", () => {
    const samples: Uint8Array = new Uint8Array([
      255, 17, 80, 0, 1, 2, 3, 0, 1, 2, 3, 255, 10, 20, 30, 255,
      4, 5, 6, 0, 7, 8, 9, 0, 3, 6, 9, 255, 4, 8, 12, 255,
      16, 8, 32, 64, 0, 16, 32, 64, 255, 0, 1, 2, 0, 7, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const pixels: readonly number[] = [
      32, 48, 128, 32, 255, 255, 128, 1,
      0, 0, 0, 0, 5, 9, 14, 255,
    ];
    assert.equal(
      encodeDrawPixels(samples, 4, 4, 2),
      btoa(String.fromCharCode(...pixels)),
    );
  });

  test("matches exact rounded division across every 2x2 opaque sum and mixed-alpha blocks", () => {
    // 1021 distinct opaque 2x2 blocks cover every possible channel sum 0..1020.
    const width: number = 2042;
    const height: number = 2;
    const samples: Uint8Array = new Uint8Array(width * height * 4);
    const expected: number[] = [];
    for (let sum: number = 0; sum <= 1020; sum++) {
      const a: number = Math.min(255, sum);
      const b: number = Math.min(255, sum - a);
      const c: number = Math.min(255, sum - a - b);
      const d: number = sum - a - b - c;
      const topRow: number = (1 * width + sum * 2) * 4;
      const bottomRow: number = (0 * width + sum * 2) * 4;
      samples.set([a, b, c, 255, b, c, d, 255], topRow);
      samples.set([c, d, a, 255, d, a, b, 255], bottomRow);
      const rounded: number = Math.min(255, Math.round((sum * 255) / 1020));
      expected.push(rounded, rounded, rounded, 255);
    }
    const decoded: Buffer = Buffer.from(
      encodeDrawPixels(samples, width, height, 2),
      "base64",
    );
    assert.deepEqual([...decoded], expected);
  });

  test("refuses short RGBA data and indivisible sample dimensions", () => {
    assert.throws(() => encodeDrawPixels(new Uint8Array(3), 1, 1, 1), /needs 4/u);
    assert.throws(
      () => encodeDrawPixels(new Uint8Array(12), 3, 1, 2),
      /factor 2 does not divide/u,
    );
  });
});
