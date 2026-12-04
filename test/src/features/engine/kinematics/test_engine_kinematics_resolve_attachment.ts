import { test_engine_kinematics_resolve_attachment as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_attachment.test";

/**
 * `AutoMovieEngineSkeletonPose.prepareResolveAttachment`: the cross-skeleton joint that fixes a child model's root
 * into a bone of a posed parent (a rider in a horse's saddle). It runs FK on
 * the parent, reads the attachment bone's world position + orientation, and
 * composes the offset into that frame.
 *
 * The fixture skeleton stacks hips(0,1,0) → spine(0,0.2,0) → chest(0,0.2,0), so
 * at rest `chest` sits at world (0,1.4,0) with identity orientation.
 *
 * Scenarios:
 *
 * 1. Rest parent and identity offset place the child on the chest within the
 *    scalar predicate tolerance. Rotation w is one and scale x is two; mutating
 *    returned scale x leaves the authored offset unchanged.
 * 2. A non-identity offset translation is placed in the bone's frame and added to
 *    the bone world position.
 * 3. Rotating the parent's root yaws the whole rig: the child inherits the bone's
 *    world rotation, and its offset translation follows the independent
 *    quarter-turn rule mapping +Z to +X while keeping height.
 * 4. Attaching to a bone absent from the skeleton throws.
 * 5. A clinical-space parent pose resolves through the supplied engine rest-frame
 *    table, so its attachment matches the numerical framed hand rather than raw
 *    rig-space FK. No displayed hand is observed by this CPU case.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers rest and rotated attachments, offset and scale ownership, missing bones and clinical frame conversion.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveAttachment with a named skeleton joint, offset transforms and parent poses. It edits one returned scale and compares clinical and raw rig-space paths.
 * @evidence contracts/development/testing.md#independent-expectations The stacked neutral offsets sum to 1.4 metres. A +Y quarter turn carries a +Z offset to +X, whose sign distinguishes the frame convention. The framed FK comparison is a numerical reference for the clinical attachment.
 */
export function test_engine_kinematics_resolve_attachment(): void {
  verify();
}
