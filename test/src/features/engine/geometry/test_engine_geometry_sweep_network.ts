import { test_engine_geometry_sweep_network as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_network.test";

/**
 * `sampleSurfaceNetwork` samples a surface network into a cage that is a closed
 * 2-manifold except at its declared rings, at every tier.
 *
 * Scenarios:
 *
 * 1. The bottle (Coons heel band, curve sides), the holed network and the branched
 *    body, at the lowest, low, medium and high tiers: every directed edge
 *    appears once, every edge borders one or two faces, the one-face edges are
 *    exactly the declared rings, and every vertex's faces form one fan.
 * 2. Dropping the bottle's rings leaves its mouth an undeclared opening, and the
 *    ring check reports it.
 * 3. Reshaping the branched body (breadth 1.15, branch 0.9) keeps every face, UV
 *    face, corner and ring of the cage at the lowest and high tiers while its
 *    target points move by more than 1e-3.
 * 4. The branched body, built mirror-symmetric across x = 0, samples at every tier
 *    to targets and controls whose mirror images are again targets and controls
 *    within 1e-9, through one involution that carries every face to a face of
 *    opposite winding: points shared by strips of different spacing are where
 *    an order-dependent rule would break it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names manifold cage and ring rules, undeclared mouth, geometry-only reshape and mirrored incidence across tiers.
 * @evidence contracts/development/testing.md#behavioral-verification Samples bottle, holed and branched surface networks and checks actual edges, vertices, UV topology and reflected controls.
 * @evidence contracts/development/testing.md#independent-expectations Each interior oriented edge must have its reverse and each single incidence must lie on a declared ring. Symmetric input requires a reflected involution that reverses face winding.
 */
export function test_engine_geometry_sweep_network(): void {
  verify();
}
