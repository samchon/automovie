import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The unit viewing direction of a pixel in the camera frame. */
export function createRecoveryPixelRay(
  inverse: readonly number[],
  pixel: readonly [number, number],
): AutoMovieVector3Tuple {
  const ray: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(inverse, [
    ...pixel,
    1,
  ]);
  const length: number = AutoMovieGeometryMath.hypot(...ray);
  return [ray[0] / length, ray[1] / length, ray[2] / length];
}
