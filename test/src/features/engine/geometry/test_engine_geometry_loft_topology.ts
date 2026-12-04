import { test_engine_geometry_loft_topology as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_topology.test";

/**
 * Loft topology stitches two rings by phase and caps a ring with a fan whose
 * winding faces away from the loft.
 *
 * Scenarios:
 *
 * 1. A three-vertex lower ring and a two-vertex upper ring are zipped after the
 *    existing indices: the lower ring starts at its least reduced phase across
 *    the seam, and on a phase tie the lower ring advances first.
 * 2. The same ring capped at the bottom and at the top produces fans of opposite
 *    winding.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the phase-ordered zipper, its seam wrap and tie rule, and the opposite cap windings.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real zipper and cap writers on index lists that already hold entries, observing the exact appended triangles.
 * @evidence contracts/development/testing.md#independent-expectations The expected triangles follow by hand from the declared phases (-pi/2 reduces to 3pi/2) and from apex-current-next and apex-next-current windings.
 */
export function test_engine_geometry_loft_topology(): void {
  verify();
}
