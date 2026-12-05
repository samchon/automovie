import { test_ingest_external_model_hierarchy_deep_cycle as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_hierarchy_deep_cycle.test";

/**
 * The common forest rejects a closing edge in the original 16,384-node chain before any motion normalization. The complete resident ingress remains the real consumer; no private function, shortened large fixture or alternate admission configuration substitutes for its cycle diagnostic.
 *
 * Scenarios:
 * 1. A two-node adjacent acyclic declaration is accepted through the same profile.
 * 2. Adding the original closing edge from node zero to node 16,383 refuses with the exact parent-cycle cause before motion inventory is returned.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs model admission on a 16,384-node cyclic declaration and requires the parent-cycle diagnostic; recursion overflow or accepting the cycle fails.
 * @evidence contracts/development/testing.md#independent-expectations Node zero's authored child edge to the final node closes the descending child chain, so the expected cycle is independent of the forest walker.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 2 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A two-node adjacent acyclic declaration is accepted through the same profile.).
 */
export function test_ingest_external_model_hierarchy_deep_cycle(): void {
  verify();
}
