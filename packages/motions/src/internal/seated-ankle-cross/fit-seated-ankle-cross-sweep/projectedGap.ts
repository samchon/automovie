import {
  AutoMovieCoreQuaternion,
  type AutoMovieCorePhysics,
} from "@automovie/core";

import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import type { ISweepPlane } from "./ISweepPlane";
import { projectionScale } from "./projectionScale";

export function projectedGap(
  plane: ISweepPlane | undefined,
  moving: ISeatedAnkleCrossShape,
  lowest: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBoundsLowestFromParent>,
): number {
  if (plane === undefined) return -Infinity;
  const movingMinimum = lowest(
    AutoMovieCoreQuaternion.rotateVectorY(
      plane.rotation,
      moving.pose.position,
    ),
    AutoMovieCoreQuaternion.multiply(plane.rotation, moving.pose.rotation),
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
