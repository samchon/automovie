import { test_engine_physics_shape_pair_contact_epa as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_shape_pair_contact_epa.test";

/**
 * EPA measures overlap and returns a witness on each of the contacting
 * surfaces.
 *
 * Scenarios:
 *
 * 1. Two pairs of equally turned boxes have different overlap axes. The nearest
 *    support plane gives the depth and both witnesses lie on their own box
 *    rather than outside a coplanar triangle's footprint.
 * 2. A pair of turned hulls made of box corners, with repeated vertices, has
 *    touching faces and then a picometre of separation or overlap.
 * 3. A capsule centred in a thin box has antipodal support. Test both a tilted
 *    capsule in a horizontal slab and a slab-capsule pair turned together.
 * 4. Two diagonally separated boxes read several candidate wires, sharing the
 *    target pose across them while retaining the analytic gap and witnesses.
 * 5. Internally bound wire and support frames share their placement for two
 *    nested boxes with local poses. Direct contact honors custom support
 *    placement on both sides.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe the turned geometry, touch boundary, and centred capsules.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public shape-pair contact and checks signed distance, world witnesses and pose reads with supplied bounds.
 * @evidence contracts/development/testing.md#independent-expectations The box overlaps and diagonal gap follow from their axis intervals and a centred capsule's depth is the slab half thickness plus its axial reach and rounding radius. The bound pair reuses exactly two world placements from its wire scan, one per EPA source.
 */
export function test_engine_physics_shape_pair_contact_epa(): void {
  verify();
}
