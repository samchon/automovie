/**
 * Undo the row filters of inflated PNG image data in place (PNG specification,
 * third edition, §9.2): each row is its filter byte, then `stride` filtered
 * bytes, which become the raw bytes. A byte's left neighbour is `step` bytes
 * back, the bytes of one whole pixel and at least one, and bytes before the
 * first row or column read as zero. The filter bytes stay where they are.
 *
 * The data must hold whole rows. It throws an `Error` naming the first row
 * whose filter is not none, sub, up, average or Paeth; the rows above it are
 * already undone.
 */
export function unfilterPngScanlines(
  rows: Uint8Array,
  stride: number,
  step: number,
): void {
  const rowSpan: number = stride + 1;
  const height: number = rows.length / rowSpan;
  const leading: number = Math.min(step, stride);
  for (let y: number = 0; y < height; y++) {
    const start: number = y * rowSpan + 1;
    const filter: number = rows[start - 1]!;
    if (filter === 0) continue;
    const above: number = start - rowSpan;
    if (filter === 1) {
      for (let x: number = step; x < stride; x++)
        rows[start + x] = (rows[start + x]! + rows[start + x - step]!) & 0xff;
    } else if (filter === 2) {
      if (y > 0)
        for (let x: number = 0; x < stride; x++)
          rows[start + x] = (rows[start + x]! + rows[above + x]!) & 0xff;
    } else if (filter === 3) {
      if (y === 0) {
        for (let x: number = step; x < stride; x++)
          rows[start + x] =
            (rows[start + x]! + (rows[start + x - step]! >> 1)) & 0xff;
      } else {
        for (let x: number = 0; x < leading; x++)
          rows[start + x] =
            (rows[start + x]! + (rows[above + x]! >> 1)) & 0xff;
        for (let x: number = step; x < stride; x++)
          rows[start + x] =
            (rows[start + x]! +
              ((rows[start + x - step]! + rows[above + x]!) >> 1)) &
            0xff;
      }
    } else if (filter === 4) {
      if (y === 0) {
        // With up = 0 and corner = 0, Paeth predicts left for every byte.
        for (let x: number = step; x < stride; x++)
          rows[start + x] =
            (rows[start + x]! + rows[start + x - step]!) & 0xff;
      } else {
        // With left = 0 and corner = 0, Paeth predicts up for the first pixel.
        for (let x: number = 0; x < leading; x++)
          rows[start + x] = (rows[start + x]! + rows[above + x]!) & 0xff;
        for (let x: number = step; x < stride; x++) {
          const left: number = rows[start + x - step]!;
          const up: number = rows[above + x]!;
          const corner: number = rows[above + x - step]!;
          const toLeft: number = up >= corner ? up - corner : corner - up;
          const toUp: number = left >= corner ? left - corner : corner - left;
          const cornerDiff: number = left + up - corner - corner;
          const toCorner: number = cornerDiff >= 0 ? cornerDiff : -cornerDiff;
          const predicted: number =
            toLeft <= toUp && toLeft <= toCorner
              ? left
              : toUp <= toCorner
                ? up
                : corner;
          rows[start + x] = (rows[start + x]! + predicted) & 0xff;
        }
      }
    } else throw new Error(`PNG row ${y} has an unknown filter ${filter}`);
  }
}
