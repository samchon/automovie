import { test_engine_kinematics_resolve_center_of_mass_pendulum as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_center_of_mass_pendulum.test";

/**
 * `AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum` is the inverted pendulum's length of
 * a body: the leg length, 1.34 times the trochanteric (hip) height (Hof,
 * Gazendam and Sinke 2005, J Biomech 38:1).
 *
 * Scenarios:
 *
 * 1. `PENDULUM` is Hof's factor, 1.34.
 * 2. A hip height of 0.9 m gives 1.206 m and one of 0.75 m gives 1.005 m.
 * 3. A hip height of 0 gives no length.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the hip-height multiplier and the path where no positive pendulum length is available.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the exposed coefficient and calls resolveAutoMovieCenterOfMassPendulum at two positive heights and at zero.
 * @evidence contracts/development/testing.md#independent-expectations The cited 1.34 coefficient gives 1.206 and 1.005 metres by multiplication. Height zero supplies no valid calibrated length.
 */
export function test_engine_kinematics_resolve_center_of_mass_pendulum(): void {
  verify();
}
