import { test_engine_physics_shape_pair_contact_scale as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_shape_pair_contact_scale.test";

/**
 * The same box contact has the same relative depth after a binary scale change.
 *
 * Scenarios:
 *
 * 1. Overlap unequal boxes at metre scale and at a scale smaller than the EPA
 *    tolerance formerly imposed by its one-metre floor. The depth comes from
 *    the least overlap axis and the witnesses lie on its opposing faces.
 */
export function test_engine_physics_shape_pair_contact_scale(): void {
  verify();
}
