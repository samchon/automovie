import { test_motions_authoring_frame_segment as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_segment.test";

/**
 * The frame owner reads a point along a link of a body, on its axis or on its
 * colliders' surface on one face, for the acting performer and a partner.
 *
 * Scenarios:
 *
 * 1. On the left upper arm's axis, share 0 is its joint, share 1 the
 *    forearm's joint and share 0.4 the point between them, each in the upper
 *    raised arm's own rotation.
 * 2. On the left thigh's front at half its length, the origin lies on the
 *    thigh's own colliders, outside by at most the cast's 1e-5 m and inside by
 *    no more than rounding (1e-12 m), ahead of the axis along the
 *    thigh's +Z, its +Y the outward normal, its +Z square to it along the
 *    thigh from hip to knee.
 * 3. A terminal link's tip, share 1, lies on that link's colliders, beyond its
 *    joint along its rest direction.
 * 4. A partner's segment is read on the partner's pose.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the axis shares, the face, the terminal tip and the partner.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on segment targets and checks them against the posed bones and the colliders.
 * @evidence contracts/development/testing.md#independent-expectations Axis points are the posed joints interpolated by the share; a face point is checked by the body's own signed distance and the frame's axes by orthogonality.
 */
export function test_motions_authoring_frame_segment(): Promise<void> {
  return verify();
}
