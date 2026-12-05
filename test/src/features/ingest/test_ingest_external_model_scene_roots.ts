import { test_ingest_external_model_scene_roots as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_scene_roots.test";

/**
 * Scene selections reference unique roots of the already validated node forest. Sharing a root between scenes does not give the node another parent.
 *
 * Scenarios:
 *
 * 1. Every profile accepts multiple roots, a root shared across scenes, and separate nodes instancing one mesh, with either default scene selected.
 * 2. Repeating a root within one scene or selecting a child as a root fails, including when the malformed scene is not the default selection.
 * 3. Scene and default-scene references must resolve; omitting scenes or their roots stays valid, while a selected scene cannot resolve an empty inventory.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs each profile with changed scene root declarations and observes unchanged mesh instances or root-selection refusal; repeated roots, selected children or unresolved scenes fail.
 * @evidence contracts/development/testing.md#independent-expectations The authored three distinct node instances and unique root lists define inventory and valid selections independently of the inspector.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 3 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: Every profile accepts multiple roots, a root shared across scenes, and separate nodes instancing one mesh, with either default scene...).
 */
export function test_ingest_external_model_scene_roots(): void {
  verify();
}
