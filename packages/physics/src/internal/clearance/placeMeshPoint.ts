import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceSurface } from "./IClearanceSurface";

const ZERO = new Float64Array(3);
const AXES = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/** Place the original point and the mesh basis on one grid for projection and parity. */
export function placeMeshPoint(
  surface: IClearanceSurface,
  at: number,
  ball: AutoMovieGeometrySeparationOperations.ISeparationCore,
  from: number,
  places: Float64Array,
): AutoMovieGeometrySeparationOperations.ISphereSeparationGrid {
  return AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
    places, at, places, from, surface.corners.origin ?? ZERO, 0,
    ball.source ?? ball.corners ?? ball.vertices, 0,
    0, ball.radius, false, undefined, ball.origin, AXES,
    undefined, ball.translationError, undefined, ball.turns,
  );
}
