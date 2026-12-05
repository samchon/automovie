import { test_ingest_external_model_hierarchy_profiles as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_hierarchy_profiles.test";

/**
 * All model profiles admit a node forest before reporting model or motion facts. Each refusal changes the same resident, otherwise accepted model declaration.
 *
 * Scenarios:
 *
 * 1. Static, glTF humanoid, motion, and VRM accept independent scene roots and a legal parent-child edge while preserving weighted hips and motion facts.
 * 2. A self-cycle, two-node cycle, repeated child, or second parent fails with its structural diagnostic under every profile, including unselected nodes.
 * 3. Child indices at the inventory length, below zero, fractional, or non-safe fail before parent traversal; index zero remains a legal child.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs all four model profiles on the same weighted/animated resident model and checks legal roots, parent propagation and structural refusals; profile-dependent forest admission fails.
 * @evidence contracts/development/testing.md#independent-expectations The authored two-node inventory, weighted hips, parent edge and malformed child lists determine expected facts and field-specific diagnostics without an arrangement-only assertion.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 3 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Static, glTF humanoid, motion, and VRM accept independent scene roots and a legal parent-child edge while preserving weighted hips and...).
 */
export function test_ingest_external_model_hierarchy_profiles(): void {
  verify();
}
