import { test_ingest_humanoid_skeleton as verify } from "../../integration/ingest/test_ingest_humanoid_skeleton";

/**
 * Resolve local rest transforms from an imported glTF rig in the Engine.
 *
 * A translated helper places the spine at y = 1.15 m in world space.
 * A 90-degree rotation through a helper rolls the imported rest orientation
 * and places the spine 0.2 m left of the hips.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls Ingest skeleton mapping and Engine forward kinematics, comparing composed helper transforms and final bone positions.
 * @evidence contracts/development/testing.md#independent-expectations The authored offsets and 90-degree Z rotation determine the local and world values by rigid transform arithmetic.
 * @evidence contracts/development/common.md#meaningful-documentation The two fixtures check distinct translation and rotation through an unmapped ancestor.
 */
export function test_ingest_humanoid_skeleton(): void {
  verify();
}
