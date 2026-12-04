import { test_engine_kinematics_resolve_center_of_mass_extrapolate as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_center_of_mass_extrapolate.test";

/**
 * `AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassExtrapolate` is Hof's extrapolated centre of
 * mass, `x + v / w0` with `w0 = sqrt(g / l)` (Hof, Gazendam and Sinke 2005, J
 * Biomech 38:1).
 *
 * Scenarios:
 *
 * 1. Under 4 m/s^2 a 1 m pendulum has `w0 = 2`, so a centre (1, 2, 3) moving (0.5,
 *    0, -1) m/s extrapolates to (1.25, 2, 2.5).
 * 2. With the default gravity a pendulum of standard gravity's metres has `w0 =
 *    1`, so the extrapolation adds the velocity itself.
 * 3. A centre at rest extrapolates to itself.
 * 4. Neither input is changed.
 * 5. A length of 0 is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the velocity correction, default gravity, a stationary centre, input ownership and zero-length refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls resolveAutoMovieCenterOfMassExtrapolate with explicit positions, velocities, gravity and pendulum lengths, then compares input snapshots.
 * @evidence contracts/development/testing.md#independent-expectations For gravity four and length one the frequency is two, so the shift is half the velocity. A length numerically equal to default gravity gives frequency one, and zero velocity leaves the centre unchanged.
 */
export function test_engine_kinematics_resolve_center_of_mass_extrapolate(): void {
  verify();
}
