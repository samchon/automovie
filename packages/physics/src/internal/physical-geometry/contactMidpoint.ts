import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Prefer the midpoint computed before rounding the two world supports. */
export function contactMidpoint(
  measured: IAutoMoviePhysicalShapePairContact,
): IAutoMovieVector3 {
  const midpoint: IAutoMovieVector3 | undefined = measured.midpoint;
  if (midpoint !== undefined) return midpoint;
  const { pointA, pointB } = measured;
  return {
    x: AutoMovieGeometryMath.midpoint(pointA.x, pointB.x),
    y: AutoMovieGeometryMath.midpoint(pointA.y, pointB.y),
    z: AutoMovieGeometryMath.midpoint(pointA.z, pointB.z),
  };
}
