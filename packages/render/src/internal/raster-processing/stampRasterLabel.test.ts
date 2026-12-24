import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { stampRasterLabel } from "./stampRasterLabel";

/** A transparent raster. */
function blank(width: number, height: number): IAutoMovieRasterImage {
  return { width, height, pixels: new Uint8ClampedArray(width * height * 4) };
}

/** Rows of the raster: `#` white, `.` the label's dark ground, a space untouched. */
function rows(raster: IAutoMovieRasterImage): string[] {
  return Array.from({ length: raster.height }, (_: unknown, y: number): string =>
    Array.from({ length: raster.width }, (__: unknown, x: number): string => {
      const offset: number = (y * raster.width + x) * 4;
      const [red, green, blue, alpha] = raster.pixels.subarray(offset, offset + 4);
      if (alpha === 0) return " ";
      if (red === 255 && green === 255 && blue === 255 && alpha === 255) return "#";
      return red === 16 && green === 16 && blue === 16 && alpha === 255 ? "." : "?";
    }).join(""),
  );
}

describe("stampRasterLabel", (): void => {
  test("draws each 3 × 5 glyph in white on an opaque dark box padded by two cells", (): void => {
    const raster: IAutoMovieRasterImage = blank(10, 10);
    stampRasterLabel(raster, "1", 1);
    // Glyph "1" is rows 010, 110, 010, 010, 111; the box is 4 + 3 = 7 wide and 9 tall.
    assert.deepEqual(rows(raster), [
      ".......   ",
      ".......   ",
      "...#...   ",
      "..##...   ",
      "...#...   ",
      "...#...   ",
      "..###..   ",
      ".......   ",
      ".......   ",
      "          ",
    ]);
  });

  test("advances four cells a glyph, scales every cell and reads letters in either case", (): void => {
    const upper: IAutoMovieRasterImage = blank(22, 18);
    const lower: IAutoMovieRasterImage = blank(22, 18);
    stampRasterLabel(upper, "T-", 2);
    stampRasterLabel(lower, "t-", 2);
    assert.deepEqual(rows(upper), rows(lower));
    // At scale 2 the box is 2 × (8 + 3) = 22 wide and 18 tall, padded by 4. Glyph
    // "t" is 111 on top over a centre stem; "-" is 111 on its middle row, four cells on.
    assert.deepEqual(rows(upper).slice(2, 12), [
      "......................",
      "......................",
      "....######............",
      "....######............",
      "......##..............",
      "......##..............",
      "......##....######....",
      "......##....######....",
      "......##..............",
      "......##..............",
    ]);
  });

  test("follows the padding and the glyph size of another font", (): void => {
    const padded: IAutoMovieRasterImage = blank(9, 11);
    stampRasterLabel(padded, "1", 1, { x: 0, y: 0 }, { ...RASTER_LABEL_FONT, padding: 3 });
    assert.deepEqual(rows(padded).slice(2, 9), [
      ".........",
      "....#....",
      "...##....",
      "....#....",
      "....#....",
      "...###...",
      ".........",
    ]);
    const wide: IAutoMovieRasterImage = blank(10, 4);
    stampRasterLabel(wide, "xx", 1, { x: 0, y: 0 }, {
      glyphWidth: 4,
      glyphHeight: 2,
      spacing: 0,
      padding: 1,
      glyphs: { x: [0b1001, 0b0110] },
    });
    assert.deepEqual(rows(wide), ["..........", ".#..##..#.", "..##..##..", ".........."]);
  });

  test("keeps two names apart in a writing the font has no glyphs for", (): void => {
    const draw = (text: string): string[] => {
      const raster: IAutoMovieRasterImage = blank(120, 9);
      stampRasterLabel(raster, text, 1);
      return rows(raster);
    };
    assert.deepEqual(draw("\u{d55c}"), draw("[d55c]"));
    assert.notDeepEqual(draw("\u{d55c}\u{ac15}"), draw("\u{d55c}\u{ae00}"));
  });

  test("draws an empty frame when the font lacks even the spelling", (): void => {
    const raster: IAutoMovieRasterImage = blank(15, 5);
    stampRasterLabel(raster, "?", 1, { x: 0, y: 0 }, {
      glyphWidth: 3, glyphHeight: 3, spacing: 0, padding: 1, glyphs: {},
    });
    // "[3f]" is four frames.
    assert.deepEqual(rows(raster), [
      ".............. ", ".############. ", ".#.##.##.##.#. ", ".############. ", ".............. ",
    ]);
  });

  test("keeps the box inside the raster, moving it in from a point near the far corner", (): void => {
    const raster: IAutoMovieRasterImage = blank(10, 10);
    stampRasterLabel(raster, "-", 1, { x: 8, y: 8 });
    // The 7 × 9 box moves to left 3, top 1; the dash lies on its third glyph row.
    assert.deepEqual(rows(raster), [
      "          ",
      "   .......",
      "   .......",
      "   .......",
      "   .......",
      "   ..###..",
      "   .......",
      "   .......",
      "   .......",
      "   .......",
    ]);
  });
});
