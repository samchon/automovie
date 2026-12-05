import { test_engine_geometry_loft_relief as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_relief.test";

/**
 * `AutoMovieEngineLoftRelief` evaluates a relief's height over its window, a
 * uniform cubic B-spline net in station and phase whose three outer rings are
 * zero: `height` gives [d, d_s, d_t], `jet` adds second derivatives and the
 * lips' station shift, `direction` the world direction it moves along, `width`
 * the window's phase width.
 *
 * Fixture: the window 10..30 mm by phase 0..1 rad, a 7 x 7 net whose only
 * nonzero control is the centre (3, 3) at 9 mm; its basis peaks at the window's
 * centre with weight 2/3 each way.
 *
 * Scenarios:
 *
 * 1. At the centre (20, 0.5) the height is 4 and both slopes 0; outside the
 *    window, at its edges and a phase past it, all zero.
 * 2. At (14, 0.3) the slopes are the central differences of the height within
 *    1e-6, and the jet's first three entries are the height's.
 * 3. The jet's second derivatives are the central differences of its slopes within
 *    1e-5.
 * 4. A zero shift net leaves the jet unchanged; a shift net of 2 mm on the 3 x 3
 *    centre block, whose weights sum to 1 at the centre, reads the height at
 *    the centre 2 mm further along the station, at 22 mm.
 * 5. With a turn (0, 0, 1) the direction at the middle phase 0.5 is the axis (1,
 *    0, 0), its derivative the turn and its second derivative minus the axis;
 *    at phase 1 it is (cos 0.5, 0, sin 0.5) with its derivative the central
 *    difference; without a turn the axis with zero derivatives.
 * 6. The width of phases (1, 1) is a whole turn; of (6, 0.5) it wraps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names heights and first and second derivatives, shifted lip and rotated direction, window boundaries and wrap.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the owner for height, jet, direction and width, comparing the results to centre values, finite differences and actual shift inputs.
 * @evidence contracts/development/testing.md#independent-expectations Two cubic centre weights of 2/3 turn the 9 mm control into height 4. The shift net adds 2 mm at the centre and the rotation follows sine and cosine; central differences distinguish derivative mistakes.
 */
export function test_engine_geometry_loft_relief(): void {
  verify();
}
