import { test_motions_posture_arm_penalty_reuse as verify } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/test_motions_posture_arm_penalty_reuse.test";

/**
 * Price one arm linearisation at several penalties and trust bounds.
 *
 * Scenarios:
 * 1. The unit hinge below x = 1 and curvature x squared over two give x =
 *    penalty until the trust or hard upper bound takes over.
 * 2. Zero penalty solves the hard-only model and does not disturb the first
 *    compiled model. A return to positive penalty reuses that structure.
 * 3. The model value charges each solution with its current penalty.
 * 4. A soft interval that holds everywhere in the original trust box still
 *    charges a violation after the box expands past it.
 */
export function test_motions_posture_arm_penalty_reuse(): void {
  verify();
}
