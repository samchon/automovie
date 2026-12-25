import type { AutoMovieVector2Tuple, IAutoMovieFont, IAutoMovieFontSegment, IAutoMovieRasterLabelFont } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawLabelFont } from "./drawLabelFont";
import { listMissingLabelLetters } from "./listMissingLabelLetters";
import { measureRasterLabel } from "./measureRasterLabel";
import { spellRasterLabel } from "./spellRasterLabel";

/** A closed contour through these corners. */
function ring(...corners: AutoMovieVector2Tuple[]): IAutoMovieFontSegment[] {
  return corners.map((start, index): IAutoMovieFontSegment => {
    const end: AutoMovieVector2Tuple = corners[(index + 1) % corners.length]!;
    return { start, control: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end };
  });
}

/** A font of 16 units from its descent of -4 to its ascent of 12, so a dot is one unit. */
const FONT: IAutoMovieFont = {
  unitsPerEm: 16, ascender: 12, descender: -4, lineGap: 0, kerning: [], fsType: null,
  names: { family: null, licenseDescription: null, licenseUrl: null },
  glyphs: [
    { codePoint: 0x41, advance: 6, contours: [ring([1, 0], [1, 4], [5, 4], [5, 0])] },
    { codePoint: 0xe9, advance: 4, contours: [ring([0, 0], [0, 1], [1, 1], [1, 0])] },
    // A square frame: the inner contour runs the other way.
    { codePoint: 0xd55c, advance: 16, contours: [
      ring([2, 0], [2, 12], [14, 12], [14, 0]),
      ring([4, 2], [12, 2], [12, 10], [4, 10]),
    ] },
  ],
};

test("draws the letters that the texts need from the outlines, with holes and widths", (): void => {
  const drawn: IAutoMovieRasterLabelFont = drawLabelFont(FONT, ["\u{d55c}"]);
  assert.deepEqual(drawn.glyphs["A"], [...Array(8).fill(0), ...Array(4).fill(0b011110), ...Array(4).fill(0)]);
  assert.equal(drawn.widths!["A"], 6);
  const full: number = 0b0011111111111100;
  const sides: number = 0b0011000000001100;
  assert.deepEqual(drawn.glyphs["\u{d55c}"], [full, full, ...Array(8).fill(sides), full, full, 0, 0, 0, 0]);
  assert.equal(measureRasterLabel("A\u{d55c}", drawn).columns, 6 + 1 + 16 + 4);
  // No text asked for it.
  assert.equal(Object.hasOwn(drawn.glyphs, "\u{e9}"), false);
});

test("keeps a stroke of one dot that falls between two columns", (): void => {
  const stem: IAutoMovieFont = { ...FONT, glyphs: [
    { codePoint: 0x49, advance: 4, contours: [ring([1.5, 0], [1.5, 12], [2.5, 12], [2.5, 0])] },
  ] };
  assert.equal(drawLabelFont(stem, []).glyphs["I"]![0], 0b0110);
});

test("spells what neither the font nor its lower or composed form has, and names it once", (): void => {
  const drawn: IAutoMovieRasterLabelFont = drawLabelFont(FONT, ["\u{d55c} e\u{301}\u{ae00}"]);
  assert.equal(spellRasterLabel("A\u{d55c}", drawn), "A\u{d55c}");
  // A font without a small a takes it from the built-in set.
  assert.equal(spellRasterLabel("a", drawn), "a");
  assert.equal(spellRasterLabel("e\u{301}", drawn), "\u{e9}");
  assert.equal(spellRasterLabel("\u{ae00}", drawn), "[ae00]");
  assert.deepEqual(listMissingLabelLetters(["\u{ae00}\u{d55c}\u{ae00}", "Z"], drawn), ["\u{ae00}"]);
  assert.deepEqual(listMissingLabelLetters(["Shot 3", "\u{d55c}"]), ["\u{d55c}"]);
});

test("doubles an ASCII letter that the font lacks and stands it on the base line", (): void => {
  const drawn: IAutoMovieRasterLabelFont = drawLabelFont(FONT, []);
  // "1" is 010, 110, 010, 010, 111 in the built-in set; the base line is under row 12.
  assert.deepEqual(drawn.glyphs["1"], [
    0, 0, 0b001100, 0b001100, 0b111100, 0b111100, 0b001100, 0b001100, 0b001100, 0b001100, 0b111111, 0b111111, 0, 0, 0, 0,
  ]);
});
