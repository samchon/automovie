import type {
  AutoMovieVector2Tuple,
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieRasterLabelFont,
} from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";

/** Rows of a letter, the usual height of a dot font that also holds Hangul and Han. */
const ROWS: number = 16;

/** Samples along each side of a dot, and the share of them that ink must cover. */
const SAMPLES: number = 4;
const INKED: number = (3 / 8) * SAMPLES * SAMPLES;

/**
 * Draw the letters that some texts need, and printable ASCII, from a font's
 * outlines into dots.
 *
 * A dot is set where ink covers at least three eighths of it, so a stroke of one
 * dot that falls between two columns is not lost. An ASCII letter that the font
 * lacks is taken from the built-in set at twice its size, because code points are
 * spelled in it. Letters stand side by side in reading order from left to right:
 * no letter is joined to its neighbour, and none runs from right to left.
 */
export function drawLabelFont(
  font: IAutoMovieFont,
  texts: Iterable<string>,
): IAutoMovieRasterLabelFont {
  const height: number = font.ascender - font.descender;
  const dot: number = (height > 0 ? height : font.unitsPerEm) / ROWS;
  const outlines: ReadonlyMap<number, IAutoMovieFontGlyph> = new Map(
    font.glyphs.map((glyph): readonly [number, IAutoMovieFontGlyph] => [
      glyph.codePoint,
      glyph,
    ]),
  );
  const glyphs: Record<string, readonly number[]> = {};
  const widths: Record<string, number> = {};
  for (let code: number = 0x20; code < 0x7f; ++code)
    add(String.fromCharCode(code));
  for (const text of texts)
    for (
      const character of
      text +
      text.normalize("NFC") +
      text.toLowerCase().normalize("NFC")
    )
      add(character);
  return {
    glyphWidth: ROWS / 2,
    glyphHeight: ROWS,
    spacing: 1,
    padding: 2,
    widths,
    glyphs,
  };

  function add(character: string): void {
    if (Object.hasOwn(glyphs, character)) return;
    const outline: IAutoMovieFontGlyph | undefined = outlines.get(
      character.codePointAt(0)!,
    );
    if (outline !== undefined) {
      // A row is one 32-bit word whose sign stays free.
      widths[character] =
        Math.min(31, Math.max(1, Math.round(outline.advance / dot)));
      glyphs[character] =
        drawGlyph(outline, font.ascender, dot, widths[character]);
      return;
    }
    if (!Object.hasOwn(RASTER_LABEL_FONT.glyphs, character)) return;
    const small: readonly number[] = RASTER_LABEL_FONT.glyphs[character]!;
    const top: number = Math.min(
      ROWS - 2 * RASTER_LABEL_FONT.glyphHeight,
      Math.max(
        0,
        Math.round(font.ascender / dot) - 2 * RASTER_LABEL_FONT.glyphHeight,
      ),
    );
    widths[character] = 2 * RASTER_LABEL_FONT.glyphWidth;
    glyphs[character] = Array.from({ length: ROWS }, (
      _: unknown,
      row: number,
    ): number => {
      const bits: number = small[Math.floor((row - top) / 2)] ?? 0;
      let twice: number = 0;
      for (
        let column: number = RASTER_LABEL_FONT.glyphWidth - 1;
        column >= 0;
        --column
      )
        twice = (twice << 2) | (((bits >> column) & 1) * 3);
      return twice;
    });
  }
}

/** Chords of one quadratic segment, whose bend at this size is below a sample. */
const CHORDS: number = 4;

/** The rows of one outline: the nonzero winding rule of font outlines, by lines of samples. */
function drawGlyph(
  { contours }: IAutoMovieFontGlyph,
  ascender: number,
  dot: number,
  width: number,
): number[] {
  const edges: (readonly [AutoMovieVector2Tuple, AutoMovieVector2Tuple])[] = [];
  for (const contour of contours)
    for (const { start, control, end } of contour) {
      let from: AutoMovieVector2Tuple = start;
      for (let chord: number = 1; chord <= CHORDS; ++chord) {
        const t: number = chord / CHORDS;
        const at = (axis: 0 | 1): number =>
          (1 -
            t) * (1 -
            t) * start[axis] +
            2 * t * (1 -
            t) * control[axis] +
            t * t * end[axis];
        const to: AutoMovieVector2Tuple = chord === CHORDS
          ? end
          : [at(0), at(1)];
        if (from[1] !== to[1]) edges.push([from, to]);
        from = to;
      }
    }
  const rows: number[] = [];
  for (let row: number = 0; row < ROWS; ++row) {
    const covered: number[] = new Array<number>(width).fill(0);
    for (let line: number = 0; line < SAMPLES; ++line) {
      const y: number = ascender - (row + (line + 0.5) / SAMPLES) * dot;
      const crossings: (readonly [number, number])[] = [];
      for (const [a, b] of edges)
        if (a[1] <= y !== b[1] <= y)
          crossings.push([
            a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]),
            a[1] < b[1] ? 1 : -1,
          ]);
      if (crossings.length === 0) continue;
      for (let sample: number = 0; sample < width * SAMPLES; ++sample) {
        const x: number = ((sample + 0.5) / SAMPLES) * dot;
        let winding: number = 0;
        for (const [crossing, way] of crossings)
          if (crossing > x) winding += way;
        if (winding !== 0) covered[Math.floor(sample / SAMPLES)]! += 1;
      }
    }
    rows.push(covered.reduce((bits: number, count: number): number =>
      (bits << 1) | (count >= INKED ? 1 : 0), 0));
  }
  return rows;
}
