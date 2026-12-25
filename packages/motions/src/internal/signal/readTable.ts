import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";

/** The value of a table at a number, linear between its rows and constant beyond them. */
export function readTable(
  rows: AutoMovieMotionSignal.IMeasure.IRead["rows"],
  number: number,
): number {
  const next: number = rows.findIndex((row) => row.number >= number);
  if (next === -1) return rows[rows.length - 1]!.value;
  if (next === 0) return rows[0].value;
  const [below, above] = [rows[next - 1]!, rows[next]!];
  const share: number = (number - below.number) / (above.number - below.number);
  return below.value + share * (above.value - below.value);
}
