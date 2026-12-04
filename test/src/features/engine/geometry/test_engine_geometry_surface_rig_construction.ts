import { test_engine_geometry_surface_rig_construction as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_surface_rig_construction.test";

/**
 * A surface rig's construction snapshot (`construction` sampling of
 * `rigSurfaceNetwork`) observes without changing the posed cage.
 *
 * Fixture: the branched body at the medium tier without volume preservation,
 * posed with the upper arm turned 30 degrees, the forearm 90 and the shin 60;
 * the observed rig samples 16 stations and lines and 8 features and curves.
 *
 * Scenarios:
 *
 * 1. The observed and plain rigs write identical controls and targets.
 * 2. The pose moves some target by more than 0.05 m.
 * 3. The observed construction keeps its rest coordinates after the pose.
 * 4. The left arm sweep alone (4 rows, 8 medium columns), posed with the arm bent,
 *    preserving volume: the observed and plain rigs write identical cages; the
 *    volume correction is active (targets differ from the unpreserved rig's by
 *    more than 1e-5); the arm moves by more than 0.05 m; the construction stays
 *    at rest.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names neutral construction ownership, posed cage equality and active volume-preserving control.
 * @evidence contracts/development/testing.md#behavioral-verification Poses observed and plain surface rigs on the same body and arm, comparing control and target arrays and the saved construction.
 * @evidence contracts/development/testing.md#independent-expectations An observer should not affect geometry, so the plain rig supplies a separate reference. The authored joint angles must move targets, and the construction snapshot remains at its saved rest positions.
 */
export function test_engine_geometry_surface_rig_construction(): void {
  verify();
}
