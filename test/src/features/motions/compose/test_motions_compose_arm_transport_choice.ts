import { test_motions_compose_arm_transport_choice as verify } from "../../../../../packages/motions/src/internal/arm-trajectory/test_motions_compose_arm_transport_choice.test";

/**
 * A three-span arm choice prepares its displayed handover once per span of
 * the chosen candidate and retains the completed preferred prefix for fallback.
 *
 * Scenarios:
 *
 * 1. The preferred choice admits all three spans in order.
 * 2. A rejected first span lets the next discrete choice reach the table.
 * 3. Exhausting the candidates resumes the preferred choice at its first
 *    refused span and surfaces a final refusal there if the solve fails.
 * 4. A different pinch or landing binds an unchanged admitted prefix. A
 *    known refusal before the changed span leaves that candidate screened out.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the span handover, ordered candidate admission and preferred fallback it verifies.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the private transport choice owner with a direct three-span candidate binder and typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations The synthetic span adds its declared one-based index to the previous wrist position. Explicit attempt logs count each fit, and the final refusal must come from the unscreened preferred solve.
 */
export function test_motions_compose_arm_transport_choice(): void {
  verify();
}
