import { test_archetype_contract_span_dependencies as verify } from "../../../../../packages/archetypes/src/core/test_archetype_contract_span_dependencies.test";

/**
 * Flexible-line dependencies read the current predecessor frame without cycles.
 *
 * Scenarios:
 *
 * 1. A second line is attached .25m along the first line's local +Y. Moving and
 *    lengthening the first line onto +Y carries it to literal(0,2.25,0).
 * 2. Reversing declarations has no effect on either actual line. Both the
 *    geometry-only floor seam and the public reposed model realize the points.
 * 3. Cyclic, duplicate, missing-cylinder, wrong-primitive and zero-radius
 *    declarations refuse; neither input geometry nor original span data
 *    changes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the source and moved span geometry, independent anchor, reordered declarations, two-node and self cycles and invalid physical span declarations.
 * @evidence contracts/development/testing.md#behavioral-verification Builds dependent cylinder spans, moves their real carrier parts and reads emitted endpoints through `lay` and reposed geometry. Reversing declaration order distinguishes dependency ordering from source order. Cycles and malformed physical spans exercise refusal paths.
 * @evidence contracts/development/testing.md#independent-expectations A segment from (0, 0, 0) to (0, 4, 0) places its midpoint at (0, 2, 0) and its local 0.25 metre Y anchor at (0, 2.25, 0). The second carrier moves independently to (3, 2, 1). A `1e-12` metre tolerance bounds rigid transforms.
 */
export function test_archetype_contract_span_dependencies(): void {
  verify();
}
