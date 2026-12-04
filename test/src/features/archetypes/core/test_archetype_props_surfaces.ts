import { test_archetype_props_surfaces as verify } from "../../../../../packages/archetypes/src/core/test_archetype_props_surfaces.test";

/**
 * The cutlery, the longbow, the projectiles and the stones declare the surfaces their records state, and each body's friction is its resting material's on concrete, or none where that material has no measured pair.
 *
 * Scenarios:
 * 1. Each part below reads back the material its record states: a spoon's, a fork's and a ladle's steel, the longbow's wooden limbs and grip, an arrow's and a bolt's wooden shaft and a bolt's steel head, a round shot's and a grenade's iron or steel, a cobble's and a boulder's stone.
 * 2. Parts whose material no record states declare none: the longbow's string, a musket ball's lead, a grenade's fuze.
 * 3. Each body carries its resting pair against concrete, as the sources give them: wood 0.61 to 0.88 static (0.745) with no kinetic for the longbow, the arrow and the bolt; steel 0.52 static and 0.46 kinetic for the cutlery, the round shot and the grenade; stone 0.57 and 0.53 for the cobble and the boulder; the musket ball, whose lead has no measured pair, no friction, static or kinetic.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the material-bearing and unspecified parts and the complete wood, steel and stone resting pairs against concrete.
 * @evidence contracts/development/testing.md#behavioral-verification Builds and reads the actual producer outputs. Checks complete surface labels for selected parts and static and kinetic friction recorded by each body, including intentionally unspecified material and friction fields.
 * @evidence contracts/development/testing.md#independent-expectations Uses literal material labels from the documented objects and separately states the measured steel and stone coefficient pairs and wood's static midpoint. The record for lead contains neither coefficient.
 */
export function test_archetype_props_surfaces(): void {
  verify();
}
