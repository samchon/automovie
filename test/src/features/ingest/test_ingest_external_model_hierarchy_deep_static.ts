import { test_ingest_external_model_hierarchy_deep_static as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_hierarchy_deep_static.test";

/**
 * Source node depth is graph data, so static admission walks parents without consuming one JavaScript call frame per node.
 *
 * Scenarios:
 *
 * 1. A 16,384-node chain with its final node selected as root is admitted and preserves the node count; static inspection does not return parent links for this assertion.
 * 2. Connecting its first node to its last produces a deterministic cycle diagnostic, including when no scene selects the cyclic component.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs static admission on a 16,384-node chain, then closes a cycle and requires its structural cause even with scene selection omitted; lost nodes, overflow or hidden cycles fail.
 * @evidence contracts/development/testing.md#independent-expectations The authored chain length and explicit cycle-closing edge determine inventory and refusal independently of implementation traversal.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 2 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A 16,384-node chain with its final node selected as root is admitted and preserves the node count; static inspection does not return...).
 */
export function test_ingest_external_model_hierarchy_deep_static(): void {
  verify();
}
