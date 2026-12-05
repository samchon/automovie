import { test_inspect_external_model_bytes as verify } from "../../../../packages/ingest/src/model/test_inspect_external_model_bytes.test";

/**
 * External model inspection binds exact containers, profiles and sidecars.
 *
 * Scenarios:
 *
 * 1. A JSON glTF resolves its exact inventory, sidecar bytes and static profile.
 * 2. A VRM accepts mandatory space padding while a GLB rejects NUL padding,
 *    pinning the glTF 2.0 JSON chunk boundary.
 * 3. A humanoid glTF resolves a weighted skin joint.
 * 4. Truncated containers, unknown profiles, absent rigs, short resources, missing
 *    BIN payloads and unweighted humanoid joints are refused.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls resident byte inspection across glTF/GLB/VRM and profiles, observing inventory/resources/weighted hips or refusal; incorrect container padding, ignored sidecars or invented rigs fail.
 * @evidence contracts/development/testing.md#independent-expectations The authored buffer layout, exact resource lengths, scene inventory and weighted joint define observations; GLB 2.0 requires space-padded JSON, contrasting the explicit NUL twin.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 4 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A JSON glTF resolves its exact inventory, sidecar bytes and static profile.).
 */
export function test_inspect_external_model_bytes(): void {
  verify();
}
