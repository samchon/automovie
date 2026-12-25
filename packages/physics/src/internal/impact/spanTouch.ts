import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Complete a direction to three unit directions at right angles.
 *
 * The first one across is square to the world axis that the normal follows least, so no
 * length in it is near 0.
 */
export function spanTouch(
  direction: Vector,
): readonly [Vector, Vector, Vector] {
  const normal: Vector = V.normalize(direction);
  const [x, y, z]: readonly number[] = V.toTuple(normal).map(Math.abs);
  const least: Vector = x <= y && x <= z
    ? V.create(1)
    : y <= z
      ? V.create(0, 1)
      : V.create(0, 0, 1);
  const across: Vector = V.normalize(V.cross(normal, least));
  return [normal, across, V.cross(normal, across)];
}
