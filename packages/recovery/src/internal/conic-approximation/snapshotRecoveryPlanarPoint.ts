import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** A planar source may reuse storage. Own the observation before the next query. */
export function snapshotRecoveryPlanarPoint(
  [x, y]: Readonly<AutoMovieVector2Tuple>,
): Readonly<AutoMovieVector2Tuple> {
  if (!Number.isFinite(x) || !Number.isFinite(y))
    throw new Error("A planar position or derivative must have finite coordinates.");
  return [x, y];
}
