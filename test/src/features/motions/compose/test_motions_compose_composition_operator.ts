import { test_motions_compose_composition_operator as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_composition_operator.test";

/**
 * Public composer callbacks share completed prefixes inside one synchronous
 * query. Each top-level preparation before-query owns a temporary scope; it
 * does not retain every sampled planning time until preparation finishes.
 *
 * The analytic base has root.x=t and pitch=10t. A trunk write adds one to
 * pitch, and a head write reads that prefix twice and writes 20t+2 to its head
 * flexion. Counters observe these owned callbacks without changing their
 * arithmetic. The two primitive inputs are deliberately reversed.
 *
 * Scenarios:
 *
 * 1. Four independent preparation queries at t and one at t+epsilon read their
 *    actual prefixes afresh. Nested base reads within each trunk evaluation
 *    still share work. Values remain 10t and 10t+1.
 * 2. Each public query owns fresh work. A retained prefix reader called outside
 *    evaluation opens fresh work for every call.
 * 3. A reentrant public posture at another time restores the outer scope, after
 *    both normal return and an inner owned exception.
 * 4. A failed outer write publishes no partial result to the next query. A reader
 *    retained by a throwing prepare also leaves no active scope.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names temporary before-query scopes, same-query prefix reuse, fresh retained readers, reentrant restoration and failure cleanup.
 * @evidence contracts/development/testing.md#behavioral-verification Composes a synthetic base with two counted primitive callbacks, then drives prepare, public posture, reentrant posture and retained reads with controlled exceptions.
 * @evidence contracts/development/testing.md#independent-expectations The base pitch is 10t and each trunk write adds 1, so two reads of that prefix give head flexion 20t + 2. Authored call sequences prescribe exact callback counts across successful, nested and failed queries.
 */
export function test_motions_compose_composition_operator(): void {
  verify();
}
