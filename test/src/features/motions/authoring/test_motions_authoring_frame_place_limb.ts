import { test_motions_authoring_frame_place_limb as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_place_limb.test";

/**
 * The frame owner reads a limb's own places: `carry`, a hand whose upper arm
 * hangs at the side, abducted just clear of the trunk, with the elbow flexed by
 * `carry.elbow`, and `hang`, an arm hanging straight or a leg hanging with the
 * knee flexed by `hang.knee`.
 *
 * Scenarios, on the standing body:
 *
 * 1. `carry` on the right is, within 2 mm, the grip socket of the entry posture
 *    with the forearm flexed by `carry.elbow`, the hand at 0 and the right
 *    upper arm abducted by the least quarter degree at which the forearm's
 *    colliders keep the tangle audit's 10 mm skin clear of every trunk collider
 *    (a scan independent of the owner's crossing search), its hand ahead of
 *    the elbow.
 * 2. `hang` for the left arm is the grip of that arm straight, abducted by
 *    asin((hip half width + thigh radius + half the hand breadth less the
 *    shoulder half width) / arm length), zero when the shoulders are wider, so the
 *    closed hand clears the thigh, its hand below the shoulder; for the right
 *    leg, the sole of the leg hanging with the knee flexed by `hang.knee`, its
 *    foot below the hip.
 * 3. A carry or hang with no side is refused on `target.side`, and a carrying leg
 *    on `target.limb`.
 * 4. The places ride the body: with the posture so far walked 0.4 m ahead and
 *    turned 30 degrees, `carry` is that posture's grip within 2 mm, not the
 *    entry's. A shoulder key keeps its offset in the displayed chest axes.
 * 5. `clasp` for the right hand lies on the left hand's dorsum before the body, +Y
 *    up, the left hand's own place one wrist thickness (two forearm radii)
 *    below it, +Y down; without a side it is refused on `target.side`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the carry, the arm's and the leg's hang and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on place targets and compares them with the stated postures' own sites.
 * @evidence contracts/development/testing.md#independent-expectations Each expected frame is the site of the posture built by hand from the entry posture and the defaults' angles.
 */
export function test_motions_authoring_frame_place_limb(): Promise<void> {
  return verify();
}
