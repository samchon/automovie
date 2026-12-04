import { test_engine_geometry_station_hermite as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_station_hermite.test";

/**
 * `AutoMovieEngineStationHermite.weights(u, H, order, quintic)` are the Hermite
 * weights of [f_a, f'_a, f''_a, f''_b, f'_b, f_b] for the value or a station
 * derivative at u of an interval of width H; `combine` applies them.
 *
 * Fixture: the interval [1, 3] (H = 2); the quintic q(s) = s^5 - 2 s^3 + s and
 * the cubic c(s) = s^3 - s, each given with value, slope and curvature at both
 * ends.
 *
 * Scenarios:
 *
 * 1. At u = 0 and 1 the value weights select f_a and f_b; the cubic slope weights
 *    at u = 0 select f'_a, and the cubic rule puts 0 on both curvatures.
 * 2. The quintic rule reproduces q, q' and q'' at u = 0.3 (s = 1.6) within 1e-12.
 * 3. The cubic rule reproduces c, c' and c'' there, its curvatures ignored.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names value, slope and curvature weights, physical span scaling and cubic versus quintic support.
 * @evidence contracts/development/testing.md#behavioral-verification Computes and applies both sets of weights on [1,3], checking exact endpoint selection and analytic interior values and derivatives.
 * @evidence contracts/development/testing.md#independent-expectations The written cubic and quintic give closed derivatives at s = 1.6. A cubic basis depends only on endpoint positions and slopes, so its curvature weights are zero.
 */
export function test_engine_geometry_station_hermite(): void {
  verify();
}
