import { test_engine_geometry_construction_join_merge_in_cut as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_join_merge_in_cut.test";

/**
 * A part merged onto a cut's wall keeps its side in the cavity: outside the
 * body there is the cutter's own inside.
 *
 * Construction: a sphere of radius 0.015 m is cut from one of radius 0.04 m on
 * its equator, and a pellet of radius 0.008 m standing half in the cavity's
 * floor is merged onto the cutter's face along the circle where the two small
 * spheres meet.
 *
 * Scenarios:
 *
 * 1. No diagnostic is recorded.
 * 2. Every vertex the pellet owns stands in the cavity, inside the cutter's
 *    sphere, and its front pole is among them.
 * 3. Every vertex the cutter's face owns stands outside the pellet.
 */
export function test_engine_geometry_construction_join_merge_in_cut(): void {
  verify();
}
