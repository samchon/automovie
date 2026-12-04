import { test_engine_geometry_natural_spline as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_natural_spline.test";

/**
 * `AutoMovieEngineNaturalSpline` is the natural cubic spline through knots
 * (zero end curvature), read as value, first and second derivative and jerk,
 * continued beyond the ends along its end tangents; its `periodic` reader and
 * `AutoMovieEnginePeriodicCubic` are the periodic cubic through equally spaced
 * phases, the latter also enclosing its range.
 *
 * Fixture: knots (0, 0), (1, 2), (3, 1), (4, 3). Its curvatures solve 6 M1 + 2
 * M2 = -15 and 2 M1 + 6 M2 = 15: M = (0, -3.75, 3.75, 0). On span [1, 3] the
 * slope at 1 is -0.5 - 2 (2 M1 + M2) / 6 = 0.75.
 *
 * Scenarios:
 *
 * 1. The curvatures are (0, -3.75, 3.75, 0) and every knot is reproduced.
 * 2. At x = 2: value 1.5, slope -1.125, curvature 0, jerk 3.75 (`read` agrees).
 * 3. At x = -1 the value is -2.625 on the start tangent; at x = 5 it is 5.625 on
 *    the end tangent 2.625, curvature and jerk 0 there.
 * 4. The periodic cubic through cos at 8 phases meets every sample, repeats every
 *    turn, is even like its data and stays within 0.005 of cos; a constant is
 *    constant.
 * 5. Its range encloses 2000 readings and lies within [-1.01, 1.01]; two controls
 *    are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names matched knots, derivatives, endpoint tangent continuation, periodic smoothness and bounded range.
 * @evidence contracts/development/testing.md#behavioral-verification Constructs open and periodic splines and queries their values, derivative orders, range and undersized periodic input.
 * @evidence contracts/development/testing.md#independent-expectations The two stated linear curvature equations give −3.75 and 3.75. Those curvatures determine the closed midpoint derivatives and outside-end continuation independently.
 */
export function test_engine_geometry_natural_spline(): void {
  verify();
}
