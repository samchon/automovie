import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "../../hand-kinematics/HUMAN_POSTURE_DIGITS";
import { prepareDigit } from "./prepareMixHumanPosture-operations/prepareDigit";
import { prepareJoints } from "./prepareMixHumanPosture-operations/prepareJoints";
import { prepareLerp } from "./prepareMixHumanPosture-operations/prepareLerp";
import { prepareLimb } from "./prepareMixHumanPosture-operations/prepareLimb";
import { prepareMove } from "./prepareMixHumanPosture-operations/prepareMove";
import { prepareRotation } from "./prepareMixHumanPosture-operations/prepareRotation";

/**
 * A posture part of the way from one to another: the weight of an additive
 * layer, as an animator's layer weight scales what the layer adds.
 *
 * `from` is the posture without the layer and `to` the posture with it. The
 * root, the heading, the tips and every joint angle move by the weight; a joint
 * only one of them sets counts as zero in the other. A limb goal both set moves
 * its point and its bend by the weight and keeps everything else of `from` (its
 * planting, its contact, its attachment), since a layer adds to a goal and
 * never changes what holds it; a goal only one of them sets is kept as that one
 * has it. A digit goal moves its point the same way and keeps the rest of
 * `from`'s (its surface, its facing, its attachment), so a hand's grip holds
 * through the mix as it does at both ends. A whole-body `rotation` blends as a
 * rotation, the shorter-arc slerp of the two turns at constant angular speed
 * with a line between their points; a posture without one counts as the
 * identity turn about the other's point.
 * Parameter from: The posture at weight 0.
 * Parameter to: The posture at weight 1.
 * Returns: The reader of the mixed posture, `from` itself at 0 and `to` itself at
 * 1, from the weight in [0, 1].
 */
export function prepareMixHumanPosture(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): (weight: number) => IAutoMovieMotionHumanPosture {
  const joints = prepareJoints(from.joints, to.joints);
  const limbs = (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
    .map((limb) => ({
      limb,
      read: prepareLimb(from.limbs[limb], to.limbs[limb]),
    }));

  // A digit goal either posture holds is kept through the mix, as a limb
  // goal is: a grip dropped between the ends would open the hand mid-blend.
  const digits =
    from.digits === undefined && to.digits === undefined
      ? undefined
      : HUMAN_POSTURE_DIGITS.map((digit) => ({
          digit,
          read: prepareDigit(from.digits?.[digit], to.digits?.[digit]),
        }));

  // A whole-body turn blends as a rotation: the shorter-arc slerp of the two
  // turns and a line between their points, a missing one the identity turn
  // about the other's point.
  const rotation = prepareRotation(from.rotation, to.rotation);

  // The chest's compression blends linearly, absent reading as none.
  const compression =
    from.compression === undefined && to.compression === undefined
      ? undefined
      : prepareLerp(from.compression ?? 0, to.compression ?? 0);
  const root = prepareMove(from.root, to.root);
  const yaw = prepareLerp(from.yaw, to.yaw);
  const pitch = prepareLerp(from.pitch, to.pitch);
  const roll = prepareLerp(from.roll, to.roll);
  return (weight: number): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return from;
    if (weight >= 1) return to;
    const held: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, read } of limbs) {
      const goal: IAutoMovieHumanLimbGoal | undefined = read(weight);
      if (goal !== undefined) held[limb] = goal;
    }
    const gripped: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const { digit, read } of digits ?? []) {
      const goal: IAutoMovieHumanDigitGoal | undefined = read(weight);
      if (goal !== undefined) gripped[digit] = goal;
    }
    return {
      root: root(weight),
      yaw: yaw(weight),
      pitch: pitch(weight),
      roll: roll(weight),
      joints: joints(weight),
      limbs: held,
      ...(rotation === undefined ? {} : { rotation: rotation(weight) }),
      ...(digits === undefined ? {} : { digits: gripped }),
      ...(compression === undefined
        ? {}
        : { compression: compression(weight) }),
    };
  };
}
