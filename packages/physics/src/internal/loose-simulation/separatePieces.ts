import { AutoMovieGeometryMath } from "@automovie/geometry";

import { shareNearest } from "./shareNearest";

/**
 * Find the least distance between two straight pieces.
 *
 * @param a Begin of the first piece.
 * @param b Its end.
 * @param c Begin of the second piece.
 * @param d Its end.
 */
export function separatePieces(
  a: IPlace,
  b: IPlace,
  c: IPlace,
  d: IPlace,
): number {
  const [s, t] = shareNearest(a, b, c, d);
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => a[axis] - c[axis] + s * (b[axis] - a[axis]) - t * (d[axis] - c[axis]),
  );
  return AutoMovieGeometryMath.hypot(x, y, z);
}

/** A place in the world, metres. */
type IPlace = readonly [number, number, number];
