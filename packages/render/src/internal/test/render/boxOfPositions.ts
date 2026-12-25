import type { IAutoMovieSubjectBox } from "@automovie/interface";

/** The box around packed xyz lists, or null where they hold no point. */
export function boxOfPositions(
  lists: readonly (readonly number[])[],
): IAutoMovieSubjectBox | null {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const positions of lists)
    for (let i: number = 0; i < positions.length; ++i) {
      const axis: number = i % 3;
      const value: number = positions[i]!;
      if (value < low[axis]!) low[axis] = value;
      if (value > high[axis]!) high[axis] = value;
    }
  return low[0] > high[0]
    ? null
    : {
        min: { x: low[0], y: low[1], z: low[2] },
        max: { x: high[0], y: high[1], z: high[2] },
      };
}
