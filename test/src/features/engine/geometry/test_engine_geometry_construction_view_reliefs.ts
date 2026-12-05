import { test_engine_geometry_construction_view_reliefs as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_view_reliefs.test";

/**
 * A view part's reliefs reach the face a construction tree realizes from it as
 * a source leaf: the realized chain is the view loft's chain with the part's
 * reliefs composed onto it (`{ ...loft.chain, reliefs }`).
 *
 * Fixture: a tube of radius 20 mm along a horizontal path from station 0 to
 * 100 with one relief, a 7 by 7 height net over stations 30..70 and phases
 * -0.6..0.6 whose centre control rises 5 mm along +X.
 *
 * Scenarios:
 *
 * 1. The relief lifts the window centre (50, 0) more than 1 mm off the bare tube,
 *    so a dropped relief reads as another surface.
 * 2. No diagnostic; at stations 10, 35, 50, 65 and 90 and phases -0.5, 0, 0.3, 2
 *    and 4, inside and outside the window, the realized point equals the
 *    composed chain's within 1e-9 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the declared relief window, lifted centre, outside-window samples and source leaf comparison.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the view leaf and samples its positions against an independently assembled loft chain with the same authored relief.
 * @evidence contracts/development/testing.md#independent-expectations The composed chain is an explicit routing benchmark. Its centre rises more than 1 mm relative to the bare chain, so silently dropping the relief fails the comparison.
 */
export function test_engine_geometry_construction_view_reliefs(): void {
  verify();
}
