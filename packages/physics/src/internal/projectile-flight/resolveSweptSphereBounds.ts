import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieWorldBounds,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Exact swept axis-aligned bounding box of a constant-gravity drag-free sphere
 * over its launch scope.
 *
 * Requires vertical gravity (`gravity.x === 0`, `gravity.z === 0`, `gravity.y < 0`)
 * so horizontal X and Z are monotone linear and only Y can achieve an interior
 * apex at `t = -velocity.y / gravity.y`.
 * Drake a09e1934 `multibody/benchmarks/free_body/free_body.cc:115-128`,
 * `test/multibody_plant_free_body_test.cc:92-117`.
 */
export function resolveSweptSphereBounds(
  { origin, velocity, gravity, radius, scope }: Launch,
  arc: Flight,
): IAutoMovieWorldBounds | null {
  const duration: number = scope.end - scope.start;
  if (
    radius <= 0 ||
    duration < 0 ||
    gravity.x !== 0 ||
    gravity.z !== 0 ||
    gravity.y >= 0
  )
    return null;
  const g: number = -gravity.y;
  const last: Vector = arc.at(scope.end).position;
  const up: number = Math.min(Math.max(0, velocity.y / g), duration);
  const apexY: number = origin.y + up * (velocity.y - (g * up) / 2);
  const bound: IAutoMovieWorldBounds = {
    min: {
      x: Math.min(origin.x, last.x) - radius,
      y: Math.min(origin.y, last.y) - radius,
      z: Math.min(origin.z, last.z) - radius,
    },
    max: {
      x: Math.max(origin.x, last.x) + radius,
      y: Math.max(origin.y, last.y, apexY) + radius,
      z: Math.max(origin.z, last.z) + radius,
    },
  };
  // Detect this operation's own arithmetic overflow or collapsed bounds.
  for (const axis of ["x", "y", "z"] as const)
    if (
      AutoMovieGeometryMath.overflowsBinary64(bound.min[axis]) ||
      AutoMovieGeometryMath.overflowsBinary64(bound.max[axis]) ||
      bound.min[axis] >= bound.max[axis]
    )
      return null;
  return bound;
}
