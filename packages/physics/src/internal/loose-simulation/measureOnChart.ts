import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseCharts } from "./ILooseCharts";

/**
 * Measure how far two features of a sheet lie apart on the flat piece that holds both.
 *
 * @param points Points of the one feature and then of the other.
 * @param shares Share of each point in the way between both nearest places.
 * @returns Metres, or `null` where no single piece holds all points.
 */
export function measureOnChart(
  { starts, pieces, places }: ILooseCharts,
  points: readonly number[],
  shares: readonly number[],
): number | null {
  for (let at: number = starts[points[0]!]!; at < starts[points[0]! +
    1]!; ++at) {
    const piece: number = pieces[at]!;
    const a = places[2 * at]!, b = places[2 * at + 1]!;
    let x = 0, y = 0;
    let k: number = 1;
    for (; k < points.length; ++k) {
      const end: number = starts[points[k]! + 1]!;
      let own: number = starts[points[k]!]!;
      while (own < end && pieces[own] !== piece) ++own;
      if (own === end) break;
      x += shares[k]! * (places[2 * own]! - a);
      y += shares[k]! * (places[2 * own + 1]! - b);
    }
    if (k === points.length) return AutoMovieGeometryMath.hypot(x, y);
  }
  return null;
}
