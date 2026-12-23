/** A bitmap font of a stamped label, with every size in font pixels. */
export interface IRasterLabelFont {
  /** Columns of one glyph. */
  readonly glyphWidth: number;

  /** Rows of one glyph. */
  readonly glyphHeight: number;

  /** Empty columns between glyphs, and empty rows between lines. */
  readonly spacing: number;

  /** Rows and columns of ground around the text. */
  readonly padding: number;

  /**
   * Rows of each character from the top, each row's leftmost column in its
   * highest bit. A character that is not listed is drawn blank.
   */
  readonly glyphs: Readonly<Record<string, readonly number[]>>;
}
