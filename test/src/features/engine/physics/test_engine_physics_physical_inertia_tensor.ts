import { test_engine_physics_physical_inertia_tensor as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_inertia_tensor.test";

/**
 * An inertia reader prepares the masses and principal moments of an assembly.
 * Each sample uses its supplied placements and reference point.
 *
 * Scenarios:
 *
 * 1. A 2 kg part with moments (1,2,4) at (1,2,3) gives the literal parallel-axis
 *    tensor about the origin. Rotating Z90 exchanges X/Y moments; changing one
 *    moment afterward changes its rotated component.
 * 2. Changing only mass, then centre, then reference point changes the translation
 *    term. Earlier output rows and caller-mutated rows remain independently
 *    owned across all those same-record edits.
 * 3. Adding a point mass, emptying the assembly and restoring it gives the current
 *    sum without retaining any removed part's contribution.
 * 4. A positive X-moment accessor changes from 2 to 100 between preparations. Each
 *    tensor uses the value read during its own preparation. The first
 *    diagonal entry is 2, the next is 100, and the earlier tensor retains 2.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies intrinsic tensor reuse, fresh parallel-axis inputs, nested row ownership and scalar getter admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares one operation-local reader and changes rotation, moment, mass, center, reference point and assembly membership between successive reads.
 * @evidence contracts/development/testing.md#independent-expectations Literal translated tensors, a 90-degree axis exchange, and an accessor changing diagonal XX from 2 to 100 catch stale state, aliased rows and mismatched capture.
 */
export function test_engine_physics_physical_inertia_tensor(): void {
  verify();
}
