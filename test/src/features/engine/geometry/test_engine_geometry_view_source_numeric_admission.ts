import { test_engine_geometry_view_source_numeric_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_view_source_numeric_admission.test";

/**
 * Reject out-of-domain and unrepresentable View source arithmetic before
 * evaluating an outline, path or section. Preserve extreme limits, direction
 * and phase reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names source chart coordinates, axis lengths, section derivatives and outline controls, with admitted and refused cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual four Engine preparation owners and reads their diagnosed failures and independent geometry. Includes reversed bounds, zero and overflowing separations, a negative half length, span and arclength overflow, and phase wrapping.
 * @evidence contracts/development/testing.md#independent-expectations A 3–4–5 segment has direction [3/5, 4/5, 0]. Station distances 9 and 4 give root 3 and angle π/2 on an 8 mm span. A radius-8 circle with station radius slope 2 and curvature -1 has those same scalar derivatives at its cardinal phase. Two knots at (0,2) and (2,6) give a midpoint of 4 and slope 2.
 */
export function test_engine_geometry_view_source_numeric_admission(): void {
  verify();
}
