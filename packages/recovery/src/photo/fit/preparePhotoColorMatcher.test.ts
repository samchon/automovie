import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhotoColorMatcher } from "./preparePhotoColorMatcher";

// Synthetic palette to exercise arbitrary caller-provided display colors.
const swatches: Record<AutoMovieHumanHairColor, string> = {
  black: "#101010", darkBrown: "#37281e", brown: "#694230", lightBrown: "#a97455",
  blond: "#deb880", auburn: "#914c35", red: "#d55a23", gray: "#909090", white: "#ededed",
};
const matchHair: ReturnType<typeof preparePhotoColorMatcher> = preparePhotoColorMatcher(swatches);

test("an opaque Human swatch returns its category and its original display bytes", () => {
  for (const [name, hex] of Object.entries(swatches)) {
    const pixel: Uint8ClampedArray = new Uint8ClampedArray([...Buffer.from(hex.slice(1), "hex"), 255]);
    assert.deepEqual(matchHair(pixel), { color: name, hex, pixel: hex, distance: 0 });
  }
});

test("near-black and near-white samples choose the ends of the hair palette", () => {
  assert.equal(matchHair(new Uint8ClampedArray([0, 1, 2, 255]))?.color, "black");
  assert.equal(matchHair(new Uint8ClampedArray([255, 254, 253, 255]))?.color, "white");
});

test("missing or partly transparent pixels have no unambiguous display color", () => {
  for (const pixel of [[], [42, 42, 42], [42, 42, 42, 0], [42, 42, 42, 254]])
    assert.equal(matchHair(new Uint8ClampedArray(pixel)), null);
});

test("any palette is matched and the distance tells how far the nearest colour is", () => {
  const paint = preparePhotoColorMatcher({ racingRed: "#c1121f", deepSea: "#003049", cream: "#fdf0d5", slate: "#669bbc" });
  assert.deepEqual(paint(new Uint8ClampedArray([0x00, 0x30, 0x49, 255])), { color: "deepSea", hex: "#003049", pixel: "#003049", distance: 0 });
  const far = paint(new Uint8ClampedArray([0, 255, 0, 255]));
  assert.ok(far !== null && far.distance > 0.2);
  // White has lightness 1 and black 0 with no chroma, by the definition of the space.
  const ends = preparePhotoColorMatcher({ white: "#ffffff" })(new Uint8ClampedArray([0, 0, 0, 255]));
  assert.ok(ends !== null && Math.abs(ends.distance - 1) < 1e-6);
  assert.throws(() => preparePhotoColorMatcher({}), /at least one colour/);
});
