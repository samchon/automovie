import { test_ingest_motion_node_hierarchy as verify } from "../../../../packages/ingest/src/model/test_ingest_motion_node_hierarchy.test";

/**
 * A motion sampler retains its target and quaternion payload when its ancestry is deep.
 *
 * Scenarios:
 * 1. Every non-root node links to the next authored parent in an input larger than the call stack.
 * 2. The root terminates that chain. Only the leaf carries two authored identity rotations.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public inspection result.
 * @evidence contracts/development/testing.md#independent-expectations Each numbered source child has its next index as parent.
 * @evidence contracts/development/common.md#meaningful-documentation Names depth, target and sampled rotation.
 */
export function test_ingest_motion_node_hierarchy(): void {
  verify();
}
