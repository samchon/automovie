/**
 * Build the cumulative offset table for a list of rows once when row heights
 * or viewport height change, so scroll events only binary-search the table.
 */
export function prepareInspectorRowOffsets(
  heights: readonly (number | undefined)[],
  view: number,
): Float64Array {
  let knownSum: number = 0;
  let knownCount: number = 0;
  for (let i: number = 0; i < heights.length; ++i) {
    const height: number | undefined = heights[i];
    if (height !== undefined) {
      knownSum += height;
      ++knownCount;
    }
  }
  const mean: number = knownCount === 0 ? view : knownSum / knownCount;
  const offsets: Float64Array = new Float64Array(heights.length + 1);
  let total: number = 0;
  for (let i: number = 0; i < heights.length; ++i) {
    total += heights[i] ?? mean;
    offsets[i + 1] = total;
  }
  return offsets;
}
