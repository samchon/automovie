import { test_motions_authoring_frame_hit as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_hit.test";

/**
 * The frame owner casts a ray onto a body's colliders and frames the hit: the
 * point on the skin, +Y its outward normal, +Z the ray's direction across
 * that normal.
 *
 * Scenarios:
 *
 * 1. A ray from a metre ahead of the belly straight back meets the body
 *    within the cast's 1e-5 m of its colliders, its +Y facing back along the
 *    ray and its axes orthonormal, with the right forearm across the belly.
 * 2. Over the same ray, the forearm stops it; limited to the trunk's links,
 *    it passes the forearm and meets the trunk behind it, farther along.
 * 3. A ray onto a partner's back meets the partner's body as it is displayed.
 * 4. A zero direction is refused on `direction` as `parameter`, and a ray
 *    aimed away from the body on `direction` as `reach`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the belly, the forearm in the way, the trunk-only ray, the partner's back and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner's hit on stated postures and checks it with the body's own signed distance.
 * @evidence contracts/development/testing.md#independent-expectations A hit lies on the colliders to the cast's tolerance and faces the ray's start; a ray limited to the trunk meets it behind a forearm that stops the unlimited ray.
 */
export function test_motions_authoring_frame_hit(): Promise<void> {
  return verify();
}
