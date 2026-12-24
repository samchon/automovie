import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** A planar source may reuse storage. Own the observation before the next query. */
export function snapshotRecoveryPlanarPoint(
  [x, y]: Readonly<AutoMovieVector2Tuple>,
): Readonly<AutoMovieVector2Tuple> {
  // Detects arithmetic overflow produced by the planar evaluator.
  if (Math.abs(x) === Infinity || Math.abs(y) === Infinity)
    throw new Error("A planar position or derivative must have finite coordinates.");
  return [x, y];
}
