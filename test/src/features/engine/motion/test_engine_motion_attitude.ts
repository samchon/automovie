import { test_engine_motion_attitude as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_attitude.test";

/**
 * `AutoMovieEngineMotionAttitude` banks a body by its acceleration, slews it
 * between two attitudes and caps joints' turning speeds.
 *
 * Scenarios:
 *
 * 1. At rest facing +Z a body stands level: identity, no tilt, no bank, load 1.
 * 2. A level left turn at 20 m/s on a curvature of 1/50, facing +Z under a
 *    gravity of 10, accelerates 8 toward +X and banks `atan(0.8)` to the left
 *    with a load of `sqrt(1.64)`.
 * 3. A drone accelerating 10 level under a gravity of 10 tilts 45 degrees with
 *    its up axis along (0, 1, 1), its nose pitched down.
 * 4. Free fall refuses as `freefall`, and a nose along the force as `forward`.
 * 5. A slew of 90 degrees about +Y starts and ends at rest at its attitudes,
 *    is half way at mid-time, and reads its turning speed as the rotation's
 *    central difference.
 * 6. A slew given the far quaternion sign still takes the shorter way, and one
 *    between equal attitudes ends where it begins.
 * 7. Two joints asked to jump 90 degrees at 1 s, capped at 90 and 45 degrees
 *    per second to 2 s: the first arrives as the window ends, the second has
 *    half left, and neither turns faster than its cap.
 * 8. Outside its window the limit reads the asked rotations.
 */
export function test_engine_motion_attitude(): void {
  verify();
}
