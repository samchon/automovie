import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Complete one to three perpendicular unit vectors to a frame. */
export function createPhotoAxes(
  directions: readonly Readonly<AutoMovieVector3Tuple>[],
): AutoMovieVector3Tuple[] {
  const axes: AutoMovieVector3Tuple[] = directions.map(
    ([x, y, z]: Readonly<AutoMovieVector3Tuple>) => [x, y, z],
  );
  if (axes.length === 1) {
    const [x, y, z] = axes[0]!.map(Math.abs) as AutoMovieVector3Tuple;
    const other: AutoMovieVector3Tuple = x <= y && x <= z
      ? [1, 0, 0]
      : y <= z
        ? [0, 1, 0]
        : [0, 0, 1];
    axes.push(unit(AutoMovieGeometrySolidVector.cross(axes[0]!, other)));
  }
  if (axes.length === 2)
    axes.push(unit(AutoMovieGeometrySolidVector.cross(axes[0]!, axes[1]!)));
  return axes;
}

function unit(vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const length: number = AutoMovieGeometryMath.hypot(...vector);
  return vector.map(
    (value: number): number => value / length,
  ) as AutoMovieVector3Tuple;
}
