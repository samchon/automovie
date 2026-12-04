import { test_engine_geometry_chart_orientation as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_chart_orientation.test";

/**
 * `orientSolidChart(a, b, c)` returns the exact sign of det(b - a, c - a) of
 * the represented binary64 inputs, so an exact contact is told from a nearby
 * point.
 *
 * Scenarios:
 *
 * 1. With N = 2^53 - 1, det((N, N - 1), (N - 1, N - 2)) = N (N - 2) - (N - 1)^2 =
 *    -1 although the two rounded products cancel; scaled by 2^-300, 1 and 2^300
 *    (exact), cyclically permuted it stays -1, reversed or reflected it is 1.
 * 2. Axis and diagonal cases read 1 and -1; collinear and identical points read 0;
 *    a determinant of -MIN_VALUE^2 (below every subnormal) reads -1; a
 *    determinant 2 MAX_VALUE times a signed unit ordinate, whose differences
 *    overflow, reads that unit's sign.
 * 3. Each coordinate of a caller's point is read once.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names cancellation, scale extremes, axis and collinear cases, and the single-read guarantee.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public orientation owner with representative binary64 points and counted accessors, observing returned signs and read counts.
 * @evidence contracts/development/testing.md#independent-expectations The determinant N times (N−2) minus (N−1) squared is exactly −1. Power-of-two rescaling preserves sign. Reversing or reflecting a nonzero determinant changes its sign.
 */
export function test_engine_geometry_chart_orientation(): void {
  verify();
}
