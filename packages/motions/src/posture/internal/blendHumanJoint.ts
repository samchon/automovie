import {
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";

/*
 * A joint's clinical angles part of the way between two readings of them,
 * blended the way the joint moves: a ball joint as a rotation, a joint with
 * fewer freedoms angle by angle.
 *
 * A ball joint's rotation has more than one clinical triple: a raised upper arm
 * reads `[90, -30, -57]` and `[95, 112, 90]` for nearly the same arm, the two
 * readings of one rotation. A blend of the numbers would depend on which
 * reading each end is written in, and a solver writes an end in either: a
 * drink's reach read its goal `85.8/145.4/87.1` and then `94.6/-26.7/-84.6`,
 * one rotation within a third of a degree, and a blend of angles stepped 7.8
 * degrees of abduction between them. So a ball joint is blended as its two
 * rotations, on the shorter arc between them (Shoemake 1985, "Animating
 * rotation with quaternion curves", SIGGRAPH), which no reading enters.
 *
 * The arc between two rotations a joint can take may leave its range. A joint
 * whose range is stated by swing and twist (`IAutoMovieJointConstraint`
 * `swingTwist`: the shoulders and the hips) is blended inside it instead,
 * straight across the range's chart (`AutoMovieEngineSwingTwistRange.blend`): the chart reads
 * a rotation as its direction's place on the unit disc the region spans about
 * the rest direction and its twist inside its interval, which is continuous and
 * one to one over the range while the region stays short of the rest
 * direction's antipode (the shoulder's reach cap, `AutoMovieEngineDefaultHumanoidRom`). A
 * straight line between two places of a disc stays in the disc and an interval
 * is convex, so the blend stays in the range, moves continuously with both ends
 * and meets each. Blended on the arc and projected back, a shoulder carried
 * from the nape read its twist 166, -173 and -146 degrees on the way, was
 * clamped to 135 and then to -110 between two frames, and swung the elbow 417
 * mm. The result is read back as the triple the joint's three-angle box
 * prefers, the reading the limb fit gives its own solutions. Another ball joint
 * (the spine, the neck, the head) keeps the arc as it is: its range lies far
 * from the flexion where two of its angles turn about one axis, and the pose's
 * clamp keeps it in its box.
 *
 * A joint whose range lacks a freedom (the elbow with the forearm's turn has no
 * abduction, the wrist no twist, the knee only flexion) has one triple per
 * rotation, and the shorter arc between two of its rotations leaves the
 * freedoms it has: between an elbow at 12 degrees and one at 150 degrees
 * pronated 90 the arc passes through a forearm bent sideways, which reads back
 * as abduction the elbow does not own. Such a joint is therefore blended angle
 * by angle, each freedom moving on its own axis, and a freedom it lacks stays
 * where both ends hold it.
 * Parameter body: The body, for the joint's axes and range.
 * Parameter bone: The joint.
 * Parameter from: The `[flexion, abduction, twist]` at share 0, degrees.
 * Parameter to: The same at share 1.
 * Parameter share: How far from `from` to `to`, clamped to [0, 1].
 * Returns: The blended `[flexion, abduction, twist]`, degrees; an end is
 * returned as given.
 */
export function blendHumanJoint(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  share: number,
): readonly [number, number, number] {
  return blendHumanJointBetween(body, bone, from, to)(share);
}

/*
 * Blend one unchanged endpoint pair while body, canonical rig and tuple
 * values stay unchanged. The pair's numerical branch (a hinge's line, a ball
 * joint's arc or its range-bounded swing and twist) is prepared once here;
 * each share keeps original clipping, endpoints return the supplied tuples,
 * and every interior share returns a fresh reading.
 */
export function blendHumanJointBetween(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): (share: number) => readonly [number, number, number] {
  return pair(prepareHumanJointBlendFrame(body, bone), from, to);
}

/*
 * Prepare the selected joints' blend frames. A name without one is blended in
 * a frame read for that blend. The body, axes and ranges stay unchanged for
 * the reader. Each share borrows its input tuples and returns a fresh interior
 * reading.
 * Parameter body: The unchanged body for this operation.
 * Parameter needed: The joints bound before sampling, when known.
 * Returns: A joint blender whose clipped endpoints return the supplied
 * tuples.
 */
export function prepareBlendHumanJoint(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  needed: ReadonlySet<AutoMovieHumanoidBone> = new Set(),
): (
  bone: AutoMovieHumanoidBone,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  share: number,
) => readonly [number, number, number] {
  const frames: ReadonlyMap<
    AutoMovieHumanoidBone,
    IHumanJointBlendFrame | null
  > = new Map(
    [...needed].map(
      (
        bone: AutoMovieHumanoidBone,
      ): [AutoMovieHumanoidBone, IHumanJointBlendFrame | null] => [
        bone,
        prepareHumanJointBlendFrame(body, bone),
      ],
    ),
  );
  return (
    bone: AutoMovieHumanoidBone,
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    share: number,
  ): readonly [number, number, number] => {
    const frame: IHumanJointBlendFrame | null | undefined = frames.get(bone);
    return pair(
      frame === undefined ? prepareHumanJointBlendFrame(body, bone) : frame,
      from,
      to,
    )(share);
  };
}

/*
 * One endpoint pair's reader, its branch prepared once: a joint with a fixed
 * freedom (no frame) blends its angles linearly; a ball joint on the shorter
 * arc of its two rotations, or inside its swing-twist range where it declares
 * one (`AutoMovieEngineSwingTwistRange.blend`).
 */
function pair(
  frame: IHumanJointBlendFrame | null,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): (share: number) => readonly [number, number, number] {
  if (frame === null)
    return clipped(from, to, (at: number): readonly [number, number, number] => [
      from[0] + (to[0] - from[0]) * at,
      from[1] + (to[1] - from[1]) * at,
      from[2] + (to[2] - from[2]) * at,
    ]);
  const { constraint, range }: IHumanJointBlendFrame = frame;
  const a: IAutoMovieQuaternion = rotationOf(from, frame);
  const b: IAutoMovieQuaternion = rotationOf(to, frame);
  if (constraint === null || range === undefined) {
    const turn: (share: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(a, b);
    return clipped(from, to, (at: number): readonly [number, number, number] =>
      readRotation(AutoMovieEngineQuaternion.normalize(turn(at)), frame),
    );
  }
  const turn: (share: number) => IAutoMovieQuaternion =
    AutoMovieEngineSwingTwistRange.prepareBlend(a, b, constraint, range);
  return clipped(from, to, (at: number): readonly [number, number, number] =>
    readRotation(turn(at), frame),
  );
}

/*
 * A pair's reader clipped to its endpoints, which are returned as given.
 */
function clipped(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  read: (share: number) => readonly [number, number, number],
): (share: number) => readonly [number, number, number] {
  return (share: number): readonly [number, number, number] => {
    const s: number = Math.min(1, Math.max(0, share));
    return s <= 0 ? from : s >= 1 ? to : read(s);
  };
}

/*
 * Original endpoint literal/axis/frame argument ordering without a per-read
 * closure.
 */
function rotationOf(
  of: readonly [number, number, number],
  rig: IHumanJointBlendFrame,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
      { flexion: of[0], abduction: of[1], twist: of[2] },
      rig.basis,
      rig.rest,
    ),
  );
}

/*
 * Original chart-choice domain construction and clinical readback ordering.
 */
function readRotation(
  blended: IAutoMovieQuaternion,
  rig: IHumanJointBlendFrame,
): readonly [number, number, number] {
  const read: IAutoMovieResolvedJointAngles = AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
    blended,
    rig.basis,
    rig.rest,
    rig.domain,
  );
  return [read.flexion, read.abduction, read.twist];
}
