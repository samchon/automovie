import { test_engine_math_scalar_helpers as verify } from "../../../../../packages/engine/src/math/test_engine_math_scalar_helpers.test";

/**
 * The scalar helpers that other engine code shares.
 *
 * Scenarios:
 *
 * 1. `shortestDegrees` wraps 190 to -170, -190 to 170, 540 to 180 and keeps a
 *    half turn of either sign at 180.
 * 2. `clamp` bounds 5 and -5 to [-1, 2] and keeps 0.5; NaN stays NaN.
 * 3. `orient2d` of (0, 0), (2, 0), (0, 3) is 6, its reverse -6 and three
 *    collinear points 0.
 * 4. `fitsBinary64Product` holds for 1e154 squared and for infinity by zero,
 *    and fails for 1e155 squared.
 * 5. `periodicWidth` of knots 0, 1, 3 on a period of 4 is 1, 2, 1.
 */
export function test_engine_math_scalar_helpers(): void {
  verify();
}
