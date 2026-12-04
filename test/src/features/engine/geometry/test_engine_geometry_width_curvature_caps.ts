import { test_engine_geometry_width_curvature_caps as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_width_curvature_caps.test";

/**
 * A curvature width's `caps` bound its chord by a table round the loop, and the
 * share of the radius still bounds every chord.
 *
 * Fixture: a traced curve of eight points whose part surface is a cylinder and
 * whose tangent runs along the cylinder's axis, so the part's curvature across
 * the curve is one over the cylinder's radius, in closed form. The caps
 * alternate between 1 and 3 mm over four values.
 *
 * Scenarios:
 *
 * 1. On a 100 mm cylinder a share of 0.5 allows 50 mm, so the chords at the
 *    table's own parameters are its values.
 * 2. On a 4 mm cylinder the same share allows 2 mm, so the 3 mm caps give 2 mm
 *    and the 1 mm caps stay.
 * 3. Without caps the one cap holds all round.
 * 4. A table of three values, or with a value of zero, is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cylinder's closed form, the table and each expected chord.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the chords the width owner returns at the table's parameters and its refusals.
 * @evidence contracts/development/testing.md#independent-expectations A cylinder's curvature across a line of its own direction is the reciprocal of its radius.
 * @evidence contracts/development/testing.md#distinguishing-cases The wide cylinder isolates the table, the narrow one the share, the capless width the constant and two malformed tables the admission.
 */
export function test_engine_geometry_width_curvature_caps(): void {
  verify();
}
