import { test_engine_geometry_solid_merge_rail_explain as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_merge_rail_explain.test";

/**
 * `AutoMovieEngineSolidMerge.create` names the premise its rail solve failed,
 * with that solve's numbers, and a join's `explain(t)` explains a found rail
 * with the same numbers as `rail(t)`.
 *
 * Fixture: a column of radius 20 standing on the floor plane z = 0, seeded at
 * phase 0, 48 columns, tolerance 1e-12.
 *
 * Scenarios:
 *
 * 1. A part rail at station -5, behind the contact, is refused with a `rails`
 *    diagnostic naming "does not lie on its kept side", "station -5" and
 *    "facing 1".
 * 2. Rails of width 8 on both faces solve: at the first curve point the
 *    explanation has no refusal, facing 1, side 1, lambda 8 within 1e-6, and
 *    the rail of `rail(t)` (the same s and host face).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the failed kept-side premise and the successful rail's matching explanation.
 * @evidence contracts/development/testing.md#behavioral-verification Creates a join with a backward part rail and another with admitted widths, then checks diagnostic text and returned rail and explanation data.
 * @evidence contracts/development/testing.md#independent-expectations Station −5 lies behind contact on the written side. The successful rail's prescribed width 8 fixes lambda, and both read routes describe the same chart root.
 */
export function test_engine_geometry_solid_merge_rail_explain(): void {
  verify();
}
