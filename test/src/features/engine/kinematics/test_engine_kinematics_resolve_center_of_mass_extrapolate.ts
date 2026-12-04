import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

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
  const centre: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const velocity: IAutoMovieVector3 = { x: 0.5, y: 0, z: -1 };
  TestValidator.predicate(
    "x + v / w0",
    vclose(
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(1, 4)(
        centre,
        velocity,
      ),
      { x: 1.25, y: 2, z: 2.5 },
      ROUNDING,
    ),
  );
  TestValidator.predicate(
    "standard gravity by default",
    vclose(
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(STANDARD_GRAVITY)(
        centre,
        velocity,
      ),
      { x: 1.5, y: 2, z: 2 },
      ROUNDING,
    ),
  );
  TestValidator.predicate(
    "a centre at rest",
    vclose(
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(1.2)(
        centre,
        { x: 0, y: 0, z: 0 },
      ),
      centre,
      0,
    ),
  );
  TestValidator.predicate(
    "the inputs are unchanged",
    vclose(centre, { x: 1, y: 2, z: 3 }, 0) &&
      vclose(velocity, { x: 0.5, y: 0, z: -1 }, 0),
  );
  TestValidator.predicate(
    "a length of 0 is refused",
    throwsError(() =>
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
        0,
      ),
    ),
  );
}

/** Rounding of one quotient and one sum per component, metres. */
const ROUNDING: number = 1e-12;

/** Standard gravity, m/s^2 (3rd CGPM, 1901). */
const STANDARD_GRAVITY: number = 9.80665;
