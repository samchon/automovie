import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { half as humanPropOutcomeHalf } from "./half";

/**
 * A body's radius: its least round shape's, or half its boxes' least extent;
 * none without such a shape.
 */
export function radius(prop: IAutoMovieMotionHumanProp): number | undefined {
  let least: number = Infinity;
  for (const shape of prop.shapes ??
    [])
    least =
    Math.min(least, humanPropOutcomeHalf(shape));
  return least === Infinity ? undefined : least;
}
