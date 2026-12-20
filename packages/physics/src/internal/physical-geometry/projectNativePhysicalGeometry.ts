import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Project a point onto a collider's shape in its current placement. */
export function projectNativePhysicalGeometry(
  collider: IAutoMoviePreparePhysicalGeometry.ICollider,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const nearest = AutoMovieGeometryPhysics.preparePhysicalShapeNearest(
    collider.shape,
  );
  return { ...nearest(collider.pose, point, point).point };
}
