import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import type { IPreparedPostureSolved } from "./IPreparedPostureSolved";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { solveHumanGoals } from "./solveHumanGoals";

/*
 * Solve a laid motion's goals at the second a preparation reads it, each on its
 * own, and write their joints. Under a transition they are solved on the body
 * without its offsets, which then move every limb.
 */
export function solvePreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  laid: IPreparedPostureLaid,
  bare: IAutoMovieMotionHumanPosture | undefined,
): readonly IPreparedPostureSolved[] {
  const on: IAutoMovieMotionHumanPosture = bare ?? posture;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS)
    if (
      laid.track.channels.includes(limb) &&
      laid.assembled.limbs[limb] !== undefined
    )
      limbs[limb] = laid.assembled.limbs[limb];
  if (Object.keys(limbs).length === 0 && laid.read.digits === undefined)
    return [];
  const solved: solveHumanGoals.ISolved = solveHumanGoals(props.body, {
    posture: on,
    read: laid.read,
    limbs,
    near: {},
    legs: undefined,
    replant: bare === undefined,
  });
  for (const joint of solved.pose.joints) {
    const channel: AutoMovieMotionHumanChannel = motionHumanChannel(joint.bone);
    const was: readonly [number, number, number] | undefined =
      on.joints[joint.bone];
    if (
      channel === "trunk" ||
      channel === "head" ||
      !laid.track.channels.includes(channel) ||
      (joint.flexion === was?.[0] &&
        joint.abduction === was?.[1] &&
        joint.twist === was?.[2])
    )
      continue;
    const angles: readonly [number, number, number] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
    mixPreparedJoint(props, posture, joint.bone, angles, laid.share);
    if (bare !== undefined)
      mixPreparedJoint(props, bare, joint.bone, angles, laid.share);
  }
  return bare === undefined
    ? []
    : [
        {
          plants: solved.plants,
          seeds: solved.seeds,
          toes: {
            leftToes: bare.joints.leftToes,
            rightToes: bare.joints.rightToes,
          },
          share: laid.share,
        },
      ];
}
