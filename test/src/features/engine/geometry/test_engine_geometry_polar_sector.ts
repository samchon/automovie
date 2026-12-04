import { test_engine_geometry_polar_sector as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_polar_sector.test";

/**
 * `AutoMovieEnginePolarSector.radius(guides, fullness, phi)` is a closed
 * section's radius jet: between guides the quintic Hermite of both guides'
 * (rho, rho', rho'') plus the sector's fullness times 64 xi^3 (1 - xi)^3;
 * `fullnessAt` inverts the rule at a sector's middle and `point` lifts a jet to
 * the (x, z) chart.
 *
 * Fixture: guides at 0, pi/2, pi and 3 pi/2 with values 2, 1, 1.5, 1, slopes
 * 0.3, -0.2, 0, 0.1 and curvatures -1, 0.5, 0, 2; fullness 0.1, 0, -0.2, 0.05.
 *
 * Scenarios:
 *
 * 1. At each guide the jet is the guide's own (value, slope, curvature), and a
 *    whole turn later the same.
 * 2. Just below each guide the jet meets it within 1e-6 (C2 across guides).
 * 3. Inside a sector the slope and curvature are the central differences of the
 *    value and slope within 1e-6.
 * 4. At the middle of sector 0 the radius rises by exactly its fullness over the
 *    unfilled rule, and `fullnessAt` returns the fullness that puts it at 1.9.
 * 5. Guides of radius 1 with no slope, curvature or fullness give the unit circle.
 *    At -pi/4 the closing sector's fullness is exactly 1/2. Its midpoint radius
 *    is 3/2, with room for the rounding of the angle reduction and basis.
 * 6. `point` of the jet (2, 0, 0) at pi/2 is (0, 2), (-2, 0), (0, -2). At zero the
 *    same jet has an exact radial acceleration of -2 along x.
 * 7. One guide is refused, and so is a sector of no width (a guide repeating the
 *    angle before it). The bisection over the guides never selects that sector,
 *    so the refusal guards the angles' order itself.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the periodic radial jet, C2 guide limits, fullness inversion, planar point lift and invalid guide layouts.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates the radius, fullness and point operations across authored guide and sector cases, sampling both derivatives and both sides of the seam.
 * @evidence contracts/development/testing.md#independent-expectations The written fullness basis is zero with its first two derivatives at each guide and equals one at midsector. Central differences verify interior derivatives. A constant radius gives the circle point jet.
 */
export function test_engine_geometry_polar_sector(): void {
  verify();
}
