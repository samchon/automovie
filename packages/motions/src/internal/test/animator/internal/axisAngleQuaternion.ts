import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** Construct a unit quaternion from a unit axis and rotation angle in radians. */
export function axisAngleQuaternion(
  axis: IAutoMovieVector3,
  angleRadians: number,
): IAutoMovieQuaternion {
  const half: number = 0.5 * angleRadians;
  const s: number = AutoMovieGeometryMath.sin(half);
  const c: number = AutoMovieGeometryMath.cos(half);
  return AutoMovieGeometryQuaternion.normalize({
    x: axis.x * s,
    y: axis.y * s,
    z: axis.z * s,
    w: c,
  });
}
