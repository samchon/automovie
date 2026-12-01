import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { orderHumanLimbs } from "../../posture/internal/orderHumanLimbs";
import type { IPreparedPostureClosed } from "./IPreparedPostureClosed";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import { layPreparedGoal } from "./layPreparedGoal";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { readPreparedVector } from "./readPreparedVector";

/*
 * Close a laid motion's limb goals on the body as the trunk's tracks left it,
 * each in closed form at its prepared fit about the goal's live frame, a limb
 * that rides another after it, then lay the prepared toes and digits.
 *
 * Under a transition the goals close on the body without its offsets, which
 * then move every limb; the planted ones are placed last, over them
 * (`plantPreparedPosture`).
 */
export function closePreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  laid: IPreparedPostureLaid,
  fits: IAutoMovieMotionHumanPreparedFits,
  bare: IAutoMovieMotionHumanPosture | undefined,
): readonly IPreparedPostureClosed[] {
  const on: IAutoMovieMotionHumanPosture = bare ?? posture;
  const written: readonly IAutoMovieMotionHumanPosture[] =
    bare === undefined ? [posture] : [bare, posture];
  const plants: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of orderHumanLimbs(laid.assembled.limbs)) {
    const goal: IAutoMovieHumanLimbGoal | undefined =
      laid.assembled.limbs[limb];
    if (goal === undefined || !laid.track.channels.includes(limb)) continue;
    if (goal.planted === true) plants[limb] = goal;
    layPreparedGoal(props, on, written, fits, limb, goal, laid.share);
  }
  for (const track of fits.joints) {
    const channel: AutoMovieMotionHumanChannel = motionHumanChannel(track.bone);
    if (
      !laid.track.channels.includes(channel) ||
      props.seconds < track.from ||
      props.seconds > track.to
    )
      continue;
    const read: IAutoMovieVector3 = readPreparedVector(
      track.angles,
      props.seconds,
    );
    for (const target of written)
      mixPreparedJoint(
        props,
        target,
        track.bone,
        [read.x, read.y, read.z],
        laid.share,
      );
  }
  return bare === undefined ||
    !LIMBS.some(
      (limb: AutoMovieHumanLimb): boolean => plants[limb] !== undefined,
    )
    ? []
    : [
        {
          plants,
          fits,
          toes: {
            leftToes: bare.joints.leftToes,
            rightToes: bare.joints.rightToes,
          },
          share: laid.share,
        },
      ];
}

/*
 * The limbs.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];
