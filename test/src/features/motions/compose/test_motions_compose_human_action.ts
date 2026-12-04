import { test_motions_compose_human_action as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_human_action.test";

/**
 * `composeMotionHumanAction` writes each primitive whose window holds a second
 * onto the base's posture in channel order, plans each once when the action is
 * composed (`prepare`, in writing order), and solves what each reads of other
 * performers when the composed plan is prepared (`ready`, after the base's own
 * `prepare`).
 *
 * A neck nod over 0 to 1 s and a left elbow bend over 0.5 to 2 s on a 2 s still
 * base.
 *
 * Scenarios:
 *
 * 1. Composing plans each primitive once, the head before the arm, and readies
 *    none.
 * 2. At 0.75 s both write; at 1.5 s only the elbow; a channel no primitive claims
 *    keeps the base.
 * 3. The plan's `prepare` solves the base first, then readies each primitive in
 *    writing order; the claimed channels are the plan's.
 * 4. Two primitives on one channel at once, and a window past the action, are
 *    refused.
 * 5. Fixed prerequisites preserve their declared channel, and a sampled
 *    prerequisite selects a known channel set only when its writer runs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names preparation order, active-window writes, support preservation, ready order, channel claims and two incompatible compositions.
 * @evidence contracts/development/testing.md#behavioral-verification Builds actions with two counted primitive callbacks and an in-memory base. Reads early and late postures and preparation events, then attempts overlapping and out-of-range writes.
 * @evidence contracts/development/testing.md#independent-expectations The input writers assign ten degrees per second, yielding 7.5 degrees while both are active and 15 degrees on the late elbow alone. Literal callback lists fix the head-before-arm and base-before-ready orders.
 */
export function test_motions_compose_human_action(): void {
  verify();
}
