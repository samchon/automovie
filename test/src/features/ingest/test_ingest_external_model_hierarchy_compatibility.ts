import { test_ingest_external_model_hierarchy_compatibility as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_hierarchy_compatibility.test";

/**
 * Forest admission does not impose the motion profile's rest-transform subset on static model bytes, nor require a scene graph for a mesh library.
 *
 * Scenarios:
 *
 * 1. Static inspection keeps accepting a legal matrix and zero or negative TRS scale, while the same node is refused by the explicit motion profile.
 * 2. A single root and an empty node inventory are accepted by static inspection; a child reference into that one-element inventory still forms a cycle.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls static and motion byte inspection on matrix and zero/negative-scale twins, then singleton and empty static forests; imposing motion TRS restrictions on static models or accepting a singleton self-cycle fails.
 * @evidence contracts/development/testing.md#independent-expectations The resident mesh/node declarations and explicitly authored invalid parent relationships supply expected inventory and structural errors rather than a saved inspector result.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 2 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Static inspection keeps accepting a legal matrix and zero or negative TRS scale, while the same node is refused by the explicit motion...).
 */
export function test_ingest_external_model_hierarchy_compatibility(): void {
  verify();
}
