import { test_engine_geometry_subject_boxes_overlap as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subject_boxes_overlap.test";

/**
 * `subjectBoxesOverlap` is the closed-box predicate shared by Engine scene
 * collision and Render collision motion broad phases.
 *
 * Scenarios:
 *
 * 1. Unit boxes that share only a face, an edge or a corner overlap.
 * 2. A box nested inside another overlaps in either argument order.
 * 3. A gap of one binary64 step past the face separates the boxes on each axis.
 */
export function test_engine_geometry_subject_boxes_overlap(): void {
  verify();
}
