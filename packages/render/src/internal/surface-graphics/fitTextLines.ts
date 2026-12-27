/**
 * Find how much smaller the letters of a text have to be for its lines to fit their box,
 * and lay the lines there.
 *
 * The box grows instead of the letters, so the lines keep their measures. A box that is
 * as much wider as the widest line or the height asks always holds the text, because its
 * lines only become fewer. From there the bounds are halved until they lie within `FIT`.
 *
 * @param lay Breaks the text to a width, and measures its lines.
 * @returns How many times the box has grown, 1 where the text fits at once.
 */
export function fitTextLines<Lines extends { readonly widest: number; readonly height: number }>(
  lay: (width: number) => Lines,
  width: number,
  height: number,
): { readonly shrink: number; readonly lines: Lines } {
  const first: Lines = lay(width);
  // Only a word that no line can break is wider than its box.
  let low: number = Math.max(1, first.widest / width);
  let high: number = Math.max(low, first.height / height);
  if (high === 1) return { shrink: 1, lines: first };
  let lines: Lines | null = null;
  while (high > low * FIT) {
    const middle: number = Math.sqrt(low * high);
    const laid: Lines = lay(width * middle);
    if (laid.widest <= width * middle && laid.height <= height * middle)
      [high, lines] = [middle, laid];
    else low = middle;
  }
  return { shrink: high, lines: lines ?? lay(width * high) };
}

/** How many times smaller than needed the letters may get. */
const FIT: number = 1.05;
