import { test_engine_motion_key_curve_bounds as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_curve_bounds.test";

/**
 * Checks finite outward bounds and the one-split range certificate.
 *
 * Scenarios:
 *
 * 1. One midpoint split certifies a nontrivial Hermite range.
 * 2. Constant vector speed has a directed upper norm.
 * 3. A one-key hold is still constrained by the range.
 * 4. A moving vector stays in its swept box with bounded Euclidean speed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hull, directed speed and hold conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public range, limit binding and speed certificate.
 * @evidence contracts/development/testing.md#independent-expectations The controls 0, 4/3, 2/3 and 1 certify after one split. An exact binary64 square bounds the constant speed. The rest-to-rest displacement (3, -4, 12) has norm 13, fixing the position box, peak and derivative control hull.
 */
export function test_engine_motion_key_curve_bounds(): void {
  verify();
}
