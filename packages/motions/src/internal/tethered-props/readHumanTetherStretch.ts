import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanTether } from "@automovie/interface";

/** Measure the distance beyond the displayed line's available length in metres. */
export function readHumanTetherStretch(span: IAutoMovieMotionHumanTether.ISpan): number {
  return Math.max(
    0,
    AutoMovieEngineVector3.distance(span.from, span.to) - span.length,
  );
}
