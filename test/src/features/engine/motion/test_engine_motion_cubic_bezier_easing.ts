import { test_engine_motion_cubic_bezier_easing as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_cubic_bezier_easing.test";

/**
 * `prepareCubicBezierEasing` prepares CSS cubic-Bézier easing: the curve from (0, 0) to
 * (1, 1) with control points (x1, y1) and (x2, y2), its ordinate read at the
 * parameter whose abscissa is the progress.
 *
 * Scenarios:
 *
 * 1. Controls (0, 0) and (1, 0): x(½) = ½, so progress ½ reads y(½) = 3 · ½ · ¼ ·
 *    0 + 3 · ¼ · ½ · 0 + ⅛ = 0.125; the mirrored controls (0, 1) and (1, 1)
 *    read 0.875, the complement; the ends are exact.
 * 2. Controls (1, 0) and (0, 1) at parameter ¾: x = 9/16 and y = 27/32, the
 *    inversion through the stationary abscissa.
 * 3. `cubicBezier` without controls is linear. Explicit controls clamp progress above 1.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the curve inversion, complementary controls, stationary abscissa, endpoint clamping, and linear default.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares cubic Bézier readers with explicit control tuples and uses one to check upper clamping. Uses `prepareEase` to check absent controls.
 * @evidence contracts/development/testing.md#independent-expectations At parameter 1/2, the first two tuples have abscissa 1/2 and ordinates 1/8 and 7/8. For controls (1, 0) and (0, 1), parameter 3/4 gives abscissa 9/16 and ordinate 27/32. The latter numerical inversion allows 1e-3.
 */
export function test_engine_motion_cubic_bezier_easing(): void {
  verify();
}
