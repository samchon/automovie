import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanTether } from "@automovie/interface";

/** Measure the distance beyond the displayed line's available length in metres. */
export function readHumanTetherStretch(
  span: IAutoMovieMotionHumanTether.ISpan,
): number {
  return Math.max(
    0,
    AutoMovieCoreVector3.distance(span.from, span.to) - span.length,
  );
}
