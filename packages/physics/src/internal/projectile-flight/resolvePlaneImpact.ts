import {
  AutoMovieGeometryMath,
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieProjectileState,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightPlane as Plane,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Resolve the first approaching impact of a constant-acceleration sphere with
 * a translating half-space plane.
 *
 * pooltool b0d23067 `pooltool/physics/utils.py:198-208`,
 * `tests/physics/test_utils.py:216-217`.
 * Quadratic root isolation: Jolt 7f019b73 `Jolt/Math/FindRoot.h:12-46`,
 * `UnitTests/Math/MathTests.cpp:86-132`.
 */
export function resolvePlaneImpact(
  launch: Launch,
  arc: Flight,
  plane: Plane,
  levelGap?: number,
): Impact | null | string {
  const length: number = Math.hypot(
    plane.normal.x,
    plane.normal.y,
    plane.normal.z,
  );
  if (
    !plane.id.length ||
    length <= 0 ||
    AutoMovieGeometryMath.overflowsBinary64(length)
  )
    return "The plane needs an id and a nonzero normal.";
  const normal: Vector = {
    x: plane.normal.x / length,
    y: plane.normal.y / length,
    z: plane.normal.z / length,
  };
  const a: number = V.dot(launch.gravity, normal) / 2;
  const b: number = V.dot(V.subtract(launch.velocity, plane.velocity), normal);
  const c: number = levelGap ??
    V.dot(V.subtract(launch.origin, plane.point), normal) - launch.radius;
  // Detect this operation's own arithmetic overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(a) ||
    AutoMovieGeometryMath.overflowsBinary64(b) ||
    AutoMovieGeometryMath.overflowsBinary64(c)
  )
    return "The normal projection exceeds the supported range.";
  if (c < 0) return "The sphere already penetrates the plane at launch.";
  if (c === 0 && b === 0 && a <= 0)
    return "A sustained initial contact requires a support law.";
  if (a >= 0 && b >= 0) return null;
  const sign = Binary.binary64SumProductsSign([
    [b, b],
    [-4, a, c],
  ]);
  if (sign === -1) return null;
  const roots: number[] = Roots.quadraticRoots(a, b, c);
  if (!roots.length || (a !== 0 && sign === 1 && roots.length !== 2))
    return "The two intersection roots cannot be resolved.";
  const t: number = a > 0 ? Math.min(...roots) : Math.max(...roots);
  const { start, end } = arc.interval;
  // Detect this operation's own arithmetic overflow.
  if (AutoMovieGeometryMath.overflowsBinary64(t) || (t === 0 && c > 0))
    return "The impact time is outside the representable range.";
  if (t < 0 || t > end - start) return null;
  const time: number = t === end - start ? end : start + t;
  if ((t > 0 && time === start) || (t < end - start && time === end))
    return "The film clock cannot distinguish the impact from a boundary.";
  const before: IAutoMovieProjectileState = arc.at(time);
  const point: Vector = V.addScaled(before.position, normal, -launch.radius);
  // Detect this operation's own arithmetic overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(point.x) ||
    AutoMovieGeometryMath.overflowsBinary64(point.y) ||
    AutoMovieGeometryMath.overflowsBinary64(point.z)
  )
    return "The contact point exceeds the supported range.";
  return { id: plane.id, time, normal, before, point };
}
