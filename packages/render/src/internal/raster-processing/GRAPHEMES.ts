/** Parts a text into the characters that a reader sees. */
export const GRAPHEMES: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "grapheme",
});
