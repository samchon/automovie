import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import type { ISolved as IPrepareSolveHumanGoalsSolved } from "../action-preparation/prepare-solve-human-goals/ISolved";
import { prepareSolveHumanGoals } from "../action-preparation/prepareSolveHumanGoals";
import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import type { IClosed } from "./prepare-close-prepared-posture/IClosed";
import type { Mix } from "./prepare-close-prepared-posture/Mix";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";

/**
 * Solve a laid motion's limb and digit goals on the body as the trunk's tracks
 * left it and write their joints: an arm placed at its prepared seed in closed
 * form, a leg continued from its own, both arms as one pair, the digits last.
 * A motion without seeds solves each goal on its own, and a read that continues
 * another second solves each from that second's fit.
 *
 * Legs that hold still keep their prepared fit (`legs`). The range clamp and
 * the planted limbs come last, over everything laid since
 * (`preparePlantPreparedPosture`).
 */
export function prepareClosePreparedPosture(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedPosture,
  seeds: IAutoMovieMotionHumanPreparedFits | undefined,
  still: boolean,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
  laid: IPreparedPostureLaid,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
) => IClosed {
  const limbs: readonly AutoMovieHumanLimb[] = HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean => track.channels.includes(limb),
  );
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  // A limb fit appends its solved records, so their order can change.
  const writers: (Mix | undefined)[] = [];
  for (const { bone } of body.skeleton.bones) {
    const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
    if (
      channel !== "trunk" &&
      channel !== "head" &&
      track.channels.includes(channel)
    )
      writers[AutoMovieEngineBoneIndex[bone]] = prepareMixPreparedJoint(
        body,
        bone,
        mixes,
      );
  }
  const kept: IAutoMovieMotionHumanPreparedFits.ILegs | undefined = still
    ? seeds?.legs
    : undefined;
  const solve: ReturnType<typeof prepareSolveHumanGoals> =
    prepareSolveHumanGoals(body);
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
    { read, assembled, weight }: IPreparedPostureLaid,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): IClosed => {
    const goals: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of limbs)
      if (assembled.limbs[limb] !== undefined)
        goals[limb] = assembled.limbs[limb];
    if (
      limbs.every(
        (limb: AutoMovieHumanLimb): boolean => goals[limb] === undefined,
      ) &&
      read.digits === undefined
    )
      return { posture, closed: undefined };
    const solved: IPrepareSolveHumanGoalsSolved = solve({
      posture,
      read,
      limbs: goals,
      near: near ?? seeds?.near(t) ?? {},
      legs:
        near === undefined &&
        kept !== undefined &&
        kept.start <= t &&
        t < kept.end &&
        weight === 1 &&
        assembled.limbs.leftLeg !== undefined &&
        assembled.limbs.rightLeg !== undefined
          ? kept
          : undefined,

    });
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    solved.pose.joints.forEach((joint: IAutoMovieJointPose): void => {
      const write: Mix | undefined =
        writers[AutoMovieEngineBoneIndex[joint.bone]];
      const was: readonly [number, number, number] | undefined =
        posture.joints[joint.bone];
      if (
        write === undefined ||
        (joint.flexion === was?.[0] &&
          joint.abduction === was?.[1] &&
          joint.twist === was?.[2])
      )
        return;
      joints[joint.bone] = write(
        joints[joint.bone],
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        weight,
      );
    });
    return {
      posture: { ...posture, joints },
      closed: {
        slot: track.slot,
        goals,
        plants: solved.plants,
        seeds: solved.seeds,
        // Digit bones sit below the wrist and never alter the limb chains
        // whose planted anchors `preparePlantPreparedPosture` preserves.
        bare: read.rotation === undefined,
        weight,
      },
    };
  };
}
