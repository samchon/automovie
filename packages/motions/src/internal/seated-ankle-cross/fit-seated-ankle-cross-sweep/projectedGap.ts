import type { AutoMovieEnginePhysics } from "@automovie/engine";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { ISweepPlane } from "./ISweepPlane";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import { projectionScale } from "./projectionScale";

export function projectedGap(
  plane: ISweepPlane | undefined,
  moving: ISeatedAnkleCrossShape,
  lowest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent>,
): number {
  if (plane === undefined) return -Infinity;
  const movingMinimum = lowest(
    AutoMovieEngineQuaternion.rotateVectorY(
      plane.rotation,
      moving.pose.position,
    ),
    AutoMovieEngineQuaternion.multiply(plane.rotation, moving.pose.rotation),
  );
  // Both extrema use the same rotated axis. Bound roundoff against the terms
  // before cancellation, using a 64-operation binary64 error bound for the
  // quaternion compositions, projections, normalization and subtraction.
  // Borderline projections go to the original exact pair query.
  const operations = 64 * Number.EPSILON;
  const roundoff =
    (operations / (1 - operations)) *
    (plane.fixedScale + projectionScale(moving));
  return movingMinimum - plane.fixedMaximum - roundoff;
}
