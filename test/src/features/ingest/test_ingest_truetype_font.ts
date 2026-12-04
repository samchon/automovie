import { test_ingest_truetype_font as verify } from "../../../../packages/ingest/src/font/test_ingest_truetype_font.test";

/**
 * Decoding a TrueType font reads back the outlines, advances, metrics, kerning
 * and names it was written with.
 *
 * The font is written in code by `syntheticTrueTypeFont`, so every expected
 * value is a number the test wrote, not one the decoder produced.
 *
 * Scenarios:
 *
 * 1. Units per em, ascender, descender, line gap, `fsType` and the three names
 *    read back exactly.
 * 2. The advances of space, `L` and `O` read back exactly, and the L–O kerning
 *    pair is −50 by code point.
 * 3. `L` is one contour of six straight segments through the written points, each
 *    control at its segment's midpoint.
 * 4. `O` has two contours of opposite winding enclosing exactly 350 000 and 100
 *    000 units², the areas of its off-curve corner arcs.
 * 5. The all-off-curve dot starts at the implied midpoint of its last and first
 *    points.
 * 6. The composite `Ö` equals `O` and the dot under the written offsets and
 *    transforms, `(0.5x + 150, y + 760)` and `(x + 0.25y + 450, y + 760)`.
 * 7. A format 12 character map decodes to the same record as format 4, and
 *    decoding the same bytes twice gives deep-equal records.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs the public decoder on font bytes and asserts the decoded record's fields, contours and kerning; it catches wrong field offsets, a misread flag or delta, a lost implied on-curve point, a wrong composite transform or a kerning pair left by glyph index.
 * @evidence contracts/development/testing.md#independent-expectations Expected values are the numbers written into the font, and the O areas come from the closed form of a quadratic arc, two thirds of its control triangle beyond its chord, per ISO/IEC 14496-22 quadratic outlines.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 7 numbered scenarios it runs, each naming the decoded fact it pins.
 */
export function test_ingest_truetype_font(): void {
  verify();
}
