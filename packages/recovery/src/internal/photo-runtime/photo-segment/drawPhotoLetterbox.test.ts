import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoLetterbox } from "./IPhotoLetterbox";
import { drawPhotoLetterbox } from "./drawPhotoLetterbox";
import { fitPhotoLetterbox } from "./fitPhotoLetterbox";

function photo(width: number, height: number, red: (x: number, y: number) => number): Pick<ImageData, "width" | "height" | "data"> {
  const data: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(4 * width * height);
  for (let i: number = 0; i < width * height; ++i) {
    data[4 * i] = red(i % width, Math.floor(i / width));
    data[4 * i + 3] = 255;
  }
  return { width, height, data };
}

describe("drawPhotoLetterbox", () => {
  it("keeps every value of a photo that has the size of the input", () => {
    const image = photo(5, 4, (x: number, y: number): number => 17 * x + 40 * y);
    const box: IPhotoLetterbox = fitPhotoLetterbox(image, { width: 5, height: 4 });
    const drawn: Float32Array = drawPhotoLetterbox(image, box, 4, (byte: number): number => byte);
    assert.deepEqual([...drawn].filter((_: number, i: number): boolean => i % 4 !== 3), [...image.data].filter((_: number, i: number): boolean => i % 4 !== 3));
    // The fourth channel is not the opacity of the photo.
    assert.ok([...drawn].filter((_: number, i: number): boolean => i % 4 === 3).every((v: number): boolean => v === 0));
  });

  it("places a wide photo whole and without stretching, with byte 0 beside it", () => {
    const image = photo(16, 8, (): number => 200);
    const box: IPhotoLetterbox = fitPhotoLetterbox(image, { width: 8, height: 8 });
    assert.deepEqual(box, { width: 8, height: 8, scale: 0.5, left: 0, top: 2 });
    const drawn: Float32Array = drawPhotoLetterbox(image, box, 3, (byte: number): number => byte - 100);
    for (let y: number = 0; y < 8; ++y)
      for (let x: number = 0; x < 8; ++x)
        assert.ok(Math.abs(drawn[3 * (8 * y + x)]! - (y >= 2 && y < 6 ? 100 : -100)) < 1e-4);
  });

  it("averages fine stripes of a reduced photo instead of picking some", () => {
    const image = photo(64, 64, (x: number): number => (x % 2 === 0 ? 0 : 200));
    const drawn: Float32Array = drawPhotoLetterbox(
      image, fitPhotoLetterbox(image, { width: 16, height: 16 }), 3, (byte: number): number => byte,
    );
    // Away from the edges each input pixel covers as many dark as bright stripes.
    for (let x: number = 1; x < 15; ++x) assert.ok(Math.abs(drawn[3 * (16 * 8 + x)]! - 100) < 1e-3);
  });
});
