import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhotoColorMatcher } from "./preparePhotoColorMatcher";

// Synthetic palette to exercise arbitrary caller-provided display colors.
const swatches: Record<AutoMovieHumanHairColor, string> = {
  black: "#101010", darkBrown: "#37281e", brown: "#694230", lightBrown: "#a97455",
  blond: "#deb880", auburn: "#914c35", red: "#d55a23", gray: "#909090", white: "#ededed",
};
const matchHair = prepare(swatches);

function prepare<Name extends string>(palette: Record<Name, string>) {
  const result = preparePhotoColorMatcher(palette);
  assert.ok(result.success);
  return result.value;
}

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

test("equal Oklab distances keep the first named swatch in either order", () => {
  const pixel = new Uint8ClampedArray([0x30, 0x62, 0x90, 255]);
  const first = prepare({ water: "#306290", paint: "#306290" });
  const other = prepare({ paint: "#306290", water: "#306290" });
  assert.equal(first(pixel)?.color, "water");
  assert.equal(other(pixel)?.color, "paint");
  assert.equal(first(pixel)?.distance, 0);
});

test("missing or partly transparent pixels have no unambiguous display color", () => {
  for (const pixel of [[], [42, 42, 42], [42, 42, 42, 0], [42, 42, 42, 254]])
    assert.equal(matchHair(new Uint8ClampedArray(pixel)), null);
});

test("any palette is matched and the distance tells how far the nearest colour is", () => {
  const paint = prepare({ racingRed: "#c1121f", deepSea: "#003049", cream: "#fdf0d5", slate: "#669bbc" });
  assert.deepEqual(paint(new Uint8ClampedArray([0x00, 0x30, 0x49, 255])), { color: "deepSea", hex: "#003049", pixel: "#003049", distance: 0 });
  const far = paint(new Uint8ClampedArray([0, 255, 0, 255]));
  assert.ok(far !== null && far.distance > 0.2);
  // White has lightness 1 and black 0 with no chroma, by the definition of the space.
  const ends = prepare({ white: "#ffffff" })(new Uint8ClampedArray([0, 0, 0, 255]));
  assert.ok(ends !== null && Math.abs(ends.distance - 1) < 1e-6);
});

test("a palette without a colour gives no matcher, and an unreadable colour is left out", () => {
  const none = preparePhotoColorMatcher({});
  assert.ok(!none.success && none.value === null);
  assert.deepEqual(none.errors.map(({ path }) => path), ["$input.swatches"]);
  const some = preparePhotoColorMatcher({ named: "red", white: "#ffffff" });
  assert.ok(!some.success && some.value !== null);
  assert.deepEqual(some.errors.map(({ path }) => path), ['$input.swatches["named"]']);
  assert.equal(some.value(new Uint8ClampedArray([200, 0, 0, 255]))?.color, "white");
});
