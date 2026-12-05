import { test_engine_geometry_construction_view_phases as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_view_phases.test";

/**
 * A view part's declared ring phases (`IAutoMovieViewPart.phases`) are the
 * realized face's grid columns; a list that does not increase, or whose length
 * is not `samples`, is refused by the loft.
 *
 * Fixture: a tube of radius 20 mm along a horizontal path from station 0 to
 * 100, 16 phases round it, realized as a source leaf with its skin at a 1e-3
 * chord.
 *
 * Scenarios:
 *
 * 1. Declared none: the skin's vertex phases are the 16 phases 2 pi k / 16.
 * 2. Declared 16 phases clustered about 0 (ten within 0.6 rad of it): the vertex
 *    phases are exactly those, which differ from the uniform ones at 14 of 16.
 * 3. The clustered list reversed, and one short: a diagnostic naming the "ring
 *    phases".
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names default phase columns, explicit clustered columns and refused reversed or short lists.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a swept tube with absent, clustered and malformed phase sequences, then reads skin vertex phases or diagnostics.
 * @evidence contracts/development/testing.md#independent-expectations The undeclared phases are 2πk/16. Authored columns are the listed distinct increasing phases themselves. Reversal and missing entries violate order or count.
 */
export function test_engine_geometry_construction_view_phases(): void {
  verify();
}
