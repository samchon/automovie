import { test_engine_geometry_monotone_interpolation as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_monotone_interpolation.test";

/**
 * `interpolateMonotone({ knots, values, period? })` is the Fritsch-Carlson
 * monotone cubic (1980); `AutoMovieEngineMonotone.slope` writes its knot
 * slopes: the mean of the two secants, 0 at a sign change or a flat secant, the
 * end secants at open ends, pairs scaled back onto the circle of radius 3.
 *
 * Scenarios:
 *
 * 1. Knots 0, 1, 2, 3 with values 0, 1, 3, 3: slopes (1, 1.5, 0, 0).
 * 2. Knots 0, 1, 2 with values 0, 10, 10.1 (secants 10 and 0.1): the first pair
 *    (10, 5.05) stays inside the circle, while the second, ratios (50.5, 1), is
 *    scaled by 3 / |(50.5, 1)|.
 * 3. A rise and fall 0, 1, 0 has slope 0 at its peak, and the curve never exceeds
 *    1 or drops below 0 between knots.
 * 4. Between knots the curve is the cubic Hermite of the slopes: at 1.5 in case 1
 *    it is 0.5 + 0.1875 + 1.5 = 2.1875; outside it holds 0 and 3; linear data
 *    on uneven knots 0, 2, 3 stays linear.
 * 5. Periodic knots 0, 1, 2 with values 0, 1, 2 and period 3 take the wrap secant
 *    -2 at knot 0 (slope 0 there) and repeat every 3; values 0, 1, -1 with
 *    period 4 average the wrap secant 0.5 with 1 to 0.75 at knot 0.
 * 6. One knot is constant; no knot, a missing value, knots not increasing and a
 *    knot at the period are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names secants, slope limiting, open and periodic reads, peak preservation and malformed input.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares slope arrays and interpolation functions from authored knots and queries their knot, midpoint, wrap and exterior values.
 * @evidence contracts/development/testing.md#independent-expectations The Fritsch-Carlson limiter scales the normalized slope pair to radius 3. The stated Hermite midpoint gives 2.1875, and a zero peak slope prevents overshoot.
 */
export function test_engine_geometry_monotone_interpolation(): void {
  verify();
}
