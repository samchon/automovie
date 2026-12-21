import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

/** Prepare the partition centre from the actual enclosing coordinates. */
export function queryEntry(
  ordinal: number,
  low: number[],
  high: number[],
): IAutoMovieSpatialQueryEntry {
  const length: number = low.length;
  if (length === 3) {
    return {
      ordinal,
      low,
      high,
      centre: [
        low[0]! / 2 + high[0]! / 2,
        low[1]! / 2 + high[1]! / 2,
        low[2]! / 2 + high[2]! / 2,
      ],
    };
  }
  const centre: number[] = new Array<number>(length);
  for (let axis: number = 0; axis < length; ++axis)
    centre[axis] = low[axis]! / 2 + high[axis]! / 2;
  return { ordinal, low, high, centre };
}
