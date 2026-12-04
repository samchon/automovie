import { test_engine_geometry_construction_rail_phase as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_rail_phase.test";

/**
 * A carried split band's `clock` inverts its rail correspondence on one turn of
 * its clock (`AutoMovieEngineConstructionSplitEdge.carried`).
 *
 * The band's `rail(c)` gives the child's phase at band clock `c`, the periodic
 * cubic through the columns' child phases; `clock(phase)` is its inverse, read
 * on the turn of the clock the phase falls on.
 *
 * Scenarios, on four columns over one turn (2π):
 *
 * 1. Columns whose child phases advance unevenly (0, 1.2, 3.0, 4.4): for clocks
 *    across the turn, `clock` of the rail's phase returns the clock.
 * 2. The same phases a whole number of turns on, or back, return the same clock.
 * 3. The phase one turn past the first column's lands on clock 0, the seam.
 * 4. Columns whose phases fall (0, -1.5, -3.1, -4.6), a child laid against the
 *    band's clock, invert the same way.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the correspondence, its inverse, the lap wrap, the seam and a reversed child.
 * @evidence contracts/development/testing.md#behavioral-verification Carries a band through the public owner and reads its rail and clock members.
 * @evidence contracts/development/testing.md#independent-expectations A function and its inverse compose to the identity; a periodic correspondence shifted by whole turns keeps its clock.
 */
export function test_engine_geometry_construction_rail_phase(): void {
  verify();
}
