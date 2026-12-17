import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhotoHairMatcher } from "./preparePhotoHairMatcher";

// Synthetic palette to exercise arbitrary caller-provided display colors.
const swatches: Record<AutoMovieHumanHairColor, string> = {
  black: "#101010", darkBrown: "#37281e", brown: "#694230", lightBrown: "#a97455",
  blond: "#deb880", auburn: "#914c35", red: "#d55a23", gray: "#909090", white: "#ededed",
};
const matchPhotoHair: ReturnType<typeof preparePhotoHairMatcher> = preparePhotoHairMatcher(swatches);

test("an opaque Human swatch returns its category and its original display bytes", () => {
  for (const [name, hex] of Object.entries(swatches)) {
    const pixel: Uint8ClampedArray = new Uint8ClampedArray([...Buffer.from(hex.slice(1), "hex"), 255]);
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
