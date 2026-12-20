import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

/** Read the lowest world height of a collider's shape in its current placement. */
export function readNativePhysicalGeometryMinimumY(
  collider: IAutoMoviePreparePhysicalGeometry.ICollider,
): number {
  return AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest(
    collider.shape,
  )(collider.pose);
}
