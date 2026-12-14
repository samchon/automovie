import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

/**
 * Project a point onto a cutting plane's `u` and `v` directions from its
 * origin.
 */
export function projectRecoveryPlanePoint(
  plane: IAutoMoviePlaneFrame,
  point: AutoMovieVector3Tuple,
): AutoMovieVector2Tuple {
  const relative: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    point,
    plane.origin,
  );
  return [
    AutoMovieCoreSolidVector.dot(relative, plane.u),
    AutoMovieCoreSolidVector.dot(relative, plane.v),
  ];
}
