import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

/** Prepare the partition centre from the actual enclosing coordinates. */
export function queryEntry(
  ordinal: number,
  low: number[],
  high: number[],
): IAutoMovieSpatialQueryEntry {
  return {
    ordinal,
    low,
    high,
    centre: low.map(
      (value: number, axis: number): number => value / 2 + high[axis]! / 2,
    ),
  };
}
