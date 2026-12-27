/**
 * The section of a part at a level, with its share of the way to the next.
 *
 * A row of the cloth that lies in a section lies there as a whole, though the level of each of its points is rounded.
 *
 * @param low Level of the first section.
 * @param step Metres between two of them, or 0 where all are at one level.
 * @param last Number of the last one.
 */
export function readGarmentRow(
  level: number,
  low: number,
  step: number,
  last: number,
): number {
  const row: number = step > 0
    ? Math.max(0, Math.min(last, (level - low) / step))
    : 0;
  return Math.abs(row - Math.round(row)) < ROUNDING ? Math.round(row) : row;
}

/** Share of the way between two sections that is no more than rounding. Far above that of a place and far below any thread. */
const ROUNDING: number = 1e-9;
