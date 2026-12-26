/**
 * The longest start of a name within a number of UTF-8 bytes that divides no
 * grapheme, so no letter loses its accent and no emoji falls apart.
 *
 * @reference [filenamify](https://github.com/sindresorhus/filenamify):
 *   truncation by UTF-8 byte budget without splitting graphemes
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
