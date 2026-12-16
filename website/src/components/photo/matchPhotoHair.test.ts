import { HUMAN_HAIR_SWATCHES } from "@automovie/human";
import assert from "node:assert/strict";
import { test } from "vitest";

import { matchPhotoHair } from "./matchPhotoHair";

test("an opaque Human swatch returns its category and its original display bytes", () => {
  for (const [name, hex] of Object.entries(HUMAN_HAIR_SWATCHES)) {
    const pixel = new Uint8ClampedArray([...Buffer.from(hex.slice(1), "hex"), 255]);
    assert.deepEqual(matchPhotoHair(pixel), { color: name, hex, pixel: hex });
  }
});

test("near-black and near-white samples choose the ends of the hair palette", () => {
  assert.equal(matchPhotoHair(new Uint8ClampedArray([0, 1, 2, 255]))?.color, "black");
  assert.equal(matchPhotoHair(new Uint8ClampedArray([255, 254, 253, 255]))?.color, "white");
});

test("missing or partly transparent pixels have no unambiguous display color", () => {
  for (const pixel of [[], [42, 42, 42], [42, 42, 42, 0], [42, 42, 42, 254]])
    assert.equal(matchPhotoHair(new Uint8ClampedArray(pixel)), null);
});
