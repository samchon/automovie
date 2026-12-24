import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightBounce as Bounce,
  IAutoMovieMotionFlightContinuation as Continuation,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Forward frictional inelastic impulse response of a sphere striking a
 * moving half-space.
 *
 * pooltool b0d23067, `pooltool/physics/resolve/sphere_half_space_collision.py:9-61`,
 * `tests/physics/resolve/ball_table/test_frictional_inelastic.py:29-61`.
 * With inertia I = k m R^2, dividing the tangential impulse by mass changes
 * contact slip speed by (1 + 1/k) times that increment (giving 2/7 for a solid sphere).
 * Normal restitution law: Drake a09e1934 `examples/bouncing_ball/bouncing_ball.h:106-130`
 * and `test/bouncing_ball_test.cc:17-73`.
 */
export function resolveSphereImpactResponse(
  { normal, before }: Impact,
  surface: Vector,
  radius: number,
  { restitution, friction, gyration }: Bounce,
  spin: Vector,
): Pick<Continuation, "after" | "spin"> | null {
  if (
    radius <= 0 ||
    restitution < 0 ||
    restitution > 1 ||
    friction < 0 ||
    gyration <= 0 ||
    gyration > 2 / 3
  )
    return null;
  const relative: Vector = V.subtract(before.velocity, surface);
  const approach: number = -V.dot(relative, normal);
  if (approach <= 0) return null;
  const tangent: Vector = V.addScaled(
    V.addScaled(relative, normal, approach),
    V.cross(spin, normal),
    -radius,
  );
  const slip: number = Math.hypot(tangent.x, tangent.y, tangent.z);
  const normalChange: number = (1 + restitution) * approach;
  const share: number =
    slip === 0
      ? 0
      : Math.min(gyration / (1 + gyration), (friction * normalChange) / slip);
  const change: Vector = V.scale(tangent, -share);
  const velocity: Vector = V.add(
    V.addScaled(before.velocity, normal, normalChange),
    change,
  );
  const angular: Vector =
    share === 0
      ? { ...spin }
      : V.addScaled(spin, V.cross(change, normal), 1 / (gyration * radius));
  // Detect this operation's own arithmetic overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(slip) ||
    AutoMovieGeometryMath.overflowsBinary64(velocity.x) ||
    AutoMovieGeometryMath.overflowsBinary64(velocity.y) ||
    AutoMovieGeometryMath.overflowsBinary64(velocity.z) ||
    AutoMovieGeometryMath.overflowsBinary64(angular.x) ||
    AutoMovieGeometryMath.overflowsBinary64(angular.y) ||
    AutoMovieGeometryMath.overflowsBinary64(angular.z)
  )
    return null;
  return {
    after: { position: { ...before.position }, velocity },
    spin: angular,
  };
}
