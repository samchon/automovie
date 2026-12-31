import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Complete a direction to three unit directions at right angles.
 *
 * The first one across is square to the world axis that the normal follows least, so no
 * length in it is near 0.
 */
export function spanTouch(
  direction: IAutoMovieVector3,
): readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] {
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(direction);
  const [x, y, z]: readonly number[] = AutoMovieGeometryVector3.toTuple(normal).map(Math.abs);
  const least: IAutoMovieVector3 = x <= y && x <= z
    ? AutoMovieGeometryVector3.create(1)
    : y <= z
      ? AutoMovieGeometryVector3.create(0, 1)
      : AutoMovieGeometryVector3.create(0, 0, 1);
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(normal, least));
  return [normal, across, AutoMovieGeometryVector3.cross(normal, across)];
}
