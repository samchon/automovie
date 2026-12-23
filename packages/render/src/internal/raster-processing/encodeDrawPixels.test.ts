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
    const pixels: readonly number[] = [44, 51, 128, 32, 255, 0, 128, 1, 0, 0, 0, 0, 5, 10, 16, 255];
    assert.equal(
      encodeDrawPixels(samples, 4, 4, 2),
      btoa(String.fromCharCode(...pixels)),
    );
  });

  test("keeps a block of one byte as it is and halves the light of a half covered block", () => {
    for (const factor of [2, 3]) {
      const samples: Uint8Array = new Uint8Array(256 * factor * factor * 4);
      for (let at: number = 0; at < samples.length; at += 4) {
        const byte: number = Math.floor(((at / 4) % (256 * factor)) / factor);
        samples.set([byte, byte, byte, 255], at);
      }
      assert.deepEqual(
        [...Buffer.from(encodeDrawPixels(samples, 256 * factor, factor, factor), "base64")],
        Array.from({ length: 256 }, (_: unknown, byte: number): number[] => [byte, byte, byte, 255]).flat(),
      );
    }
    // Half the light is 1.055 * 0.5 ^ (1 / 2.4) - 0.055 = 0.7354 of the byte range.
    const half: Uint8Array = new Uint8Array(16).fill(255);
    half.set([0, 0, 0], 0);
    half.set([0, 0, 0], 8);
    assert.deepEqual([...Buffer.from(encodeDrawPixels(half, 2, 2, 2), "base64")], [188, 188, 188, 255]);
  });

  test("refuses short RGBA data and indivisible sample dimensions", () => {
    assert.throws(() => encodeDrawPixels(new Uint8Array(3), 1, 1, 1), /needs 4/u);
    assert.throws(
      () => encodeDrawPixels(new Uint8Array(12), 3, 1, 2),
      /factor 2 does not divide/u,
    );
  });
});
