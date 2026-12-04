import { test_engine_geometry_view_section_bare_fault as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_view_section_bare_fault.test";

/**
 * `AutoMovieEngineViewSectionConic.geometryFault` judges a bare section's source,
 * and `fault` judges a measured section's girth with it.
 *
 * Scenarios:
 *
 * 1. A bare 40 by 30 mm ellipse box at the ellipse shoulder keeps its documented
 *    zero girth and zero diagonals, and `geometryFault` admits it: the source
 *    is convex and inside its supports.
 * 2. The same box prepared fully (`of`) measures a positive finite girth, and
 *    `fault` admits it too.
 * 3. A measured section whose quadrature admitted no finite length (girth
 *    Infinity) or whose girth is zero is refused by `fault`'s arclength
 *    premise, while `geometryFault` admits the same source.
 * 4. A bare section with a shoulder of 1.5, outside (0, 1), keeps its
 *    `geometryFault`, so judging only the source does not admit a broken one.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the bare contract (unmeasured zero measures), the measured girth premise and the source premises that still apply.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares actual bare and full sections and reads both public diagnostics on each, including a measured section with no admitted or a zero girth.
 * @evidence contracts/development/testing.md#independent-expectations An ellipse is convex and touches its supports, so its source has no fault; a positive girth is the perimeter's sign; the zero and Infinity girths are the documented unmeasured and unadmitted values.
 */
export function test_engine_geometry_view_section_bare_fault(): void {
  verify();
}
