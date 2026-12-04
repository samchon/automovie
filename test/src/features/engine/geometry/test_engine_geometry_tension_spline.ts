import { test_engine_geometry_tension_spline as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_tension_spline.test";

/**
 * `interpolateSpline({ knots, values, period? })` is the spline under tension
 * (Schweikert 1966, Cline 1974): at tension 0 the natural cubic spline, raised
 * only until the sixteen-part scan of every segment stays within its knots'
 * range widened by a tenth of the largest value step within two segments. Open
 * curves hold their end values outside the knots.
 *
 * Scenarios:
 *
 * 1. Knots (0, 0), (1, 2), (3, 1), (4, 3) pass the scan at tension 0: the curve
 *    equals the natural cubic spline at 400 points within 1e-12, and holds 0
 *    below and 3 above.
 * 2. The step 0, 0, 1, 1, 1 at knots 0 to 4 overshoots as a cubic, about -0.13 on
 *    the first segment (premise); the tension spline meets every knot within
 *    1e-12 and keeps every sixteenth of every segment within 0.1 of its own two
 *    knots' range.
 * 3. Periodic knots 0, 1, 2, 3 with values 0, 1, 0, -1 and period 4 repeat every 4
 *    and meet their knots.
 * 4. One knot is constant; two open knots are their straight segment.
 * 5. No knot, a missing value, knots not increasing and a knot at the period are
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the zero-tension natural case, limited overshoot, periodic and endpoint cases, and invalid knots.
 * @evidence contracts/development/testing.md#behavioral-verification Compares public tension spline reads with natural spline or written values and samples every segment against its allowed span.
 * @evidence contracts/development/testing.md#independent-expectations The written step overshoots under a natural cubic, so a scan succeeding within 0.1 is a meaningful difference. Linear and constant cases have direct values.
 */
export function test_engine_geometry_tension_spline(): void {
  verify();
}
