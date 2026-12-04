import { test_archetypes_core_frame_facing as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_frame_facing.test";

/**
 * `AutoMovieArchetypeFrame.facing` builds a frame whose +Y is `out` and +X the
 * part of `along` perpendicular to it, +Z completing a right-handed basis.
 *
 * Scenarios:
 *
 * 1. Out (0, 0, 2), along (1, 1, 0): +Y = +Z, +X = (1, 1, 0)/√2 with its +Z part
 *    (none) removed, +Z = X × Y.
 * 2. With no `along` and out along +X, the hint is world +Z, so +X = +Z.
 * 3. A subnormal along component perpendicular to +Z still sets +X.
 * 4. Zero, parallel and antiparallel directions refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the dominant normal, projected hint, default axis, subnormal direction and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public facing operation and reads the returned origin and rotated axes. Exercises the default route and malformed frames directly.
 * @evidence contracts/development/testing.md#independent-expectations A diagonal in the perpendicular plane has equal 1/sqrt(2) components. The cross product supplies the right-handed third axis. The default off the X axis, subnormal separation and represented parallel refusals distinguish normalization branches.
 */
export function test_archetypes_core_frame_facing(): void {
  verify();
}
