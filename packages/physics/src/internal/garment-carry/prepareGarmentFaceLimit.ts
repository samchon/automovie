import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMatrix2,
} from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";
import { measureGarmentStretch } from "./measureGarmentStretch";

const { orient2d } = AutoMovieGeometryBinary64Operations;

/**
 * Prepare how far one face of a cloth may be drawn out.
 *
 * @param positions Particles of the worn cloth. A face that is worn beyond the
 *   limit keeps what it was worn at.
 * @param corners Particles of the face.
 * @param flat Places of its corners on the flat pattern.
 * @param stretch Greatest admitted extension of the fabric.
 * @returns The limit, or null for a face without area on its pattern.
 */
export function prepareGarmentFaceLimit(
  positions: ArrayLike<number>, corners: readonly [number, number, number],
  [a, b, c]: readonly [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2], stretch: number,
): IGarmentFaceLimit | null {
  const flat: [number, number, number, number] = [
    b.x - a.x,
    c.x - a.x,
    b.y - a.y,
    c.y - a.y,
  ];
  // The exact sign, since rounded products can hide a face without area.
  if (orient2d(flat[0], flat[2], flat[1], flat[3], 0, 0) === 0) return null;
  const [upper, lower] = AutoMovieGeometryMatrix2.inverse([
    [flat[0], flat[1]],
    [flat[2], flat[3]],
  ]);
  const inverse: [number, number, number, number] = [...upper, ...lower];
  const worn: number = measureGarmentStretch(positions, {
    corners,
    inverse,
  }).most;
  return { corners, inverse, flat, limit: Math.max(1 + AIM * stretch, worn) };
}

/**
 * Share of the admitted extension that a face is held to. Faces settle one
 * after another, so each aims a little below what is admitted.
 */
const AIM: number = 0.97;
