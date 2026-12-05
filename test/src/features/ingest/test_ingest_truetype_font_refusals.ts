import { test_ingest_truetype_font_refusals as verify } from "../../../../packages/ingest/src/font/test_ingest_truetype_font_refusals.test";

/**
 * The TrueType decoder refuses every input outside its admitted subset, each
 * with its own diagnostic.
 *
 * Scenarios:
 *
 * 1. The `sfnt` tags `OTTO`, `ttcf`, `wOFF` and `wOF2` and an unknown version are
 *    refused as CFF outlines, a collection, WOFF, WOFF2 and not TrueType.
 * 2. Leaving out each required table refuses naming that table.
 * 3. Cutting the last table's final bytes off refuses as a table outside the
 *    bytes.
 * 4. A `loca` offset one byte past the end of `glyf` refuses as past the glyf
 *    table.
 * 5. A composite glyph citing itself refuses as containing itself.
 * 6. Shorten a table or subtable extent while retaining its bytes to detect reads
 *    beyond the declared boundary.
 * 7. The unaltered font decodes, so each refusal comes from its one change.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Feeds the original and altered in-memory fonts to the public decoder and checks refusals by format, table or glyph.
 * @evidence contracts/development/testing.md#independent-expectations OpenType specifies the sfnt tags, required tables and declared byte spans. Each negative case modifies just one fact of the unchanged positive font. A shortened table keeps its original bytes, so only checking the total file would miss the defect.
 * @evidence contracts/development/common.md#meaningful-documentation Names the malformed inputs and the independent edited and unedited cases in seven scenarios.
 */
export function test_ingest_truetype_font_refusals(): void {
  verify();
}
