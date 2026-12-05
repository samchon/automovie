import { assert, describe, test } from "../../../../../test/src/support/unit";
import { encodeDrawBase64 } from "./encodeDrawBase64";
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

  test("refuses short RGBA data and indivisible sample dimensions", () => {
    assert.throws(() => encodeDrawPixels(new Uint8Array(3), 1, 1, 1), /needs 4/u);
    assert.throws(
      () => encodeDrawPixels(new Uint8Array(12), 3, 1, 2),
      /factor 2 does not divide/u,
    );
  });

  test("encodes resolved bytes with one direct call and no fallback chunks", () => {
    class DirectBytes extends Uint8Array<ArrayBuffer> {
      public encodes: number = 0;
      public chunks: number = 0;

      public toBase64(): string {
        ++this.encodes;
        assert.deepEqual(Array.from(this), [255, 238, 221, 1]);
        return "/+7dAQ==";
      }

      public override subarray(
        begin?: number,
        end?: number,
      ): Uint8Array<ArrayBuffer> {
        ++this.chunks;
        return super.subarray(begin, end);
      }
    }

    const buffer: ArrayBuffer = new Uint8Array([255, 238, 221, 1]).buffer;
    const bytes: DirectBytes = new DirectBytes(buffer);
    assert.equal(encodeDrawBase64(bytes), "/+7dAQ==");
    assert.deepEqual([bytes.encodes, bytes.chunks], [1, 0]);
  });
});
