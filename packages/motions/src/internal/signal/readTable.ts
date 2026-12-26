import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";

/**
 * The value of a table at a number, linear between its rows and constant beyond them.
 *
 * @param next Index of the first row at or above the number, or the row count above the table.
 */
export function readTable(
  rows: AutoMovieMotionSignal.IMeasure.IRead["rows"],
  number: number,
  next: number,
): number {
  if (next === rows.length) return rows[rows.length - 1]!.value;
  if (next === 0) return rows[0].value;
  const [below, above] = [rows[next - 1]!, rows[next]!];
  const share: number = (number - below.number) / (above.number - below.number);
  return below.value + share * (above.value - below.value);
}
