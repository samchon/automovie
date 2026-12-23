/**
 * The longest start of a name within a number of UTF-8 bytes that divides no
 * grapheme, so no letter loses its accent and no emoji falls apart.
 *
 * @reference Sindre Sorhus, filenamify 7.0.0 (MIT), `truncateByGraphemeBudget`:
 *   https://github.com/sindresorhus/filenamify/blob/v7.0.0/filenamify.js
 */
export function cutFileName(name: string, bytes: number): string {
  const encoder: TextEncoder = new TextEncoder();
  if (encoder.encode(name).length <= bytes) return name;
  let used: number = 0;
  let output: string = "";
  for (const { segment } of new Intl.Segmenter(undefined, {
    granularity: "grapheme",
  }).segment(name)) {
    used += encoder.encode(segment).length;
    if (used > bytes) break;
    output += segment;
  }
  return output;
}
