import { test_engine_motion_key_curve_peak as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve_peak.test";

/**
 * Compares continuous scalar and vector peaks with independent extremum oracles.
 *
 * Scenarios:
 *
 * 1. An off-grid scalar maximum exceeds a 1,000-sample estimate.
 * 2. Stop, flat and linear cases include the closed one-sided limits.
 * 3. Vector peaks cover distinct, double, split, absent and triple roots.
 * 4. Large, tiny, subnormal and widely placed stored inputs retain their scales.
 * 5. Declining the peak estimate keeps playback, bounds and numeric admission.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the closed extrema, stationary roots and scale cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares public scalar and vector channels and reads stored peaks and bounds.
 * @evidence contracts/development/testing.md#independent-expectations Quadratic rates, minimum jerk and explicit stationarity polynomials give closed reference maxima independent of the sample grid.
 */
export function test_engine_motion_key_curve_peak(): void {
  verify();
}
