import { test_engine_physics_center_of_mass as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_center_of_mass.test";

/**
 * A model's centre of mass. `bodyCenterOfMass` is the single entry: an explicit
 * body centre wins, else `deriveCenterOfMass`, the volume-weighted centroid of
 * the primitive parts at uniform density, each part weighed by its
 * transform-scaled solid volume at its transformed centroid, and null with no
 * volume to weigh.
 *
 * Scenarios:
 *
 * 1. A unit box with the explicit centre (0.5, 0, 0) gives it; with a null centre,
 *    or no body, it derives the origin; a plane-only model gives null either
 *    way, and a mesh-only model derives null.
 * 2. Derived: a box translated to (1, 2, 3) is there; two equal boxes at ±1 meet
 *    at the origin; a unit box at the origin and a 2 m box at x = 3, volumes 1
 *    and 8, balance at x = 24 / 9, as does a unit box scaled 2 at x = 3; a cone
 *    of height 4 at y = 5 has its centroid a quarter of its height up, at y =
 *    6.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the explicit-center override and the derived center for scaled solid parts, with no center for zero-volume or mesh-only models.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the center entry with explicit, null and omitted body centers, then derives centers directly from positioned primitives.
 * @evidence contracts/development/testing.md#independent-expectations Unit and 2 m cubes supply weights 1 and 8 and yield x = 24/9. Equal opposite boxes center at zero and a 4 m cone places its centroid 1 m above its base.
 */
export function test_engine_physics_center_of_mass(): void {
  verify();
}
