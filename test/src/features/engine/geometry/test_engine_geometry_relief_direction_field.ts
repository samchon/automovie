import { test_engine_geometry_relief_direction_field as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_relief_direction_field.test";

/**
 * A relief whose height stands along a direction field of its window
 * (`IAutoMovieLoftRelief.bearing`) stands that height off its wall where one
 * axis, or one axis turned with the phase, cannot.
 *
 * Fixture: a cone lofted round a horizontal path, radius 20 + 0.1 s mm from
 * station 0 to 100, so its outward normal leans back from the radial by
 * `atan(0.1)` at every phase. One relief over stations 20..80 and phases
 * -0.8..0.8, 13 by 13 controls, its inner 7 by 7 at 1 mm, so the height is
 * exactly 1 mm over stations 38..62 and phases -0.32..0.32 (the uniform cubic's
 * partition of unity). Its axis and turn are the radial directions at phases 0
 * and pi / 2; its turn net holds each column's Greville abscissa as a phase
 * from the window's middle, which the uniform cubic reproduces exactly, so
 * `phi = t`, and its tilt net holds the cone's lean everywhere, both built
 * here and not by the engine.
 *
 * Scenarios:
 *
 * 1. The lofted wall is the cone: its radius at stations 40, 50 and 60 is 20 +
 *    0.1 s within 1e-9 mm, and its phase is the polar angle from the radial
 *    at phase 0 toward the radial at pi / 2, the premises of the closed forms
 *    below.
 * 2. At stations 40, 50, 60 and phases -0.3, -0.1, 0, 0.2, 0.3 the relief moves
 *    the wall's point by exactly the closed-form direction, `cos(psi) (cos(t)
 *    a + sin(t) b) + sin(psi) (a x b)`, and the moved point stands 1 mm off
 *    the cone, read in its meridian plane. The same net turned by the window's
 *    rule alone (`turn`, no field) stands `1 / sqrt(1.01)` off it.
 * 3. The relieved skin's jet (`AutoMovieEngineLoftJet.at`) agrees with central
 *    differences of its points in all five derivatives.
 * 4. A field without its turn direction, or with a net of another size than
 *    the heights, is refused where the height is read.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Each scenario reads the public chain readers against an independent closed form; a field ignored, read at the wrong phase, missing its station derivatives in the jet, or admitted without its frame is caught.
 */
export function test_engine_geometry_relief_direction_field(): void {
  verify();
}
