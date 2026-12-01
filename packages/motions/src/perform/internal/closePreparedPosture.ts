import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { fitHumanPosture } from "../../posture/internal/fitHumanPosture";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";
import type { IPreparedPostureClosed } from "./IPreparedPostureClosed";
import type { IPreparedPostureLaid } from "./IPreparedPostureLaid";
import { mixPreparedJoint } from "./mixPreparedJoint";
import { nearPrepared } from "./nearPrepared";

/*
 * Close a laid motion's limb and digit goals on the body as the trunk's tracks
 * left it, from its prepared fits: an arm placed at its seed in closed form, a
 * leg continued from its own, both arms as one pair, the digits last. Every
 * joint is then clamped, and a planted limb the clamp moved is placed on its
 * goal again at the fit just shown, the last stage of an animation system's
 * foot placement (ozz-animation 744eb9d, samples/foot_ik/sample_foot_ik.cc).
 *
 * Legs that hold still keep their prepared fit while nothing laid since moved
 * the root or the pelvis they hang from.
 *
 * Under a transition the goals close on the body without its offsets, which
 * then move every limb; the planted ones are placed last, over them
 * (`plantPreparedPosture`).
 */
export function closePreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  laid: IPreparedPostureLaid,
  fits: IAutoMovieMotionHumanPreparedFits | undefined,
  bare: IAutoMovieMotionHumanPosture | undefined,
): readonly IPreparedPostureClosed[] {
  const on: IAutoMovieMotionHumanPosture = bare ?? posture;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  const open: IAutoMovieMotionHumanPosture["limbs"] = {};
  const plants: IAutoMovieMotionHumanPosture["limbs"] = {};
  const kept: IAutoMovieMotionHumanPreparedFits.ILegs | undefined =
    fits?.legs !== undefined &&
    fits.legs.from <= props.seconds &&
    props.seconds <= fits.legs.to &&
    laid.share === 1 &&
    on.root === laid.root &&
    on.joints.hips === laid.hips &&
    laid.assembled.limbs.leftLeg !== undefined &&
    laid.assembled.limbs.rightLeg !== undefined
      ? fits.legs
      : undefined;
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const goal: IAutoMovieMotionHumanPosture["limbs"][AutoMovieHumanLimb] =
      laid.track.channels.includes(limb)
        ? laid.assembled.limbs[limb]
        : undefined;
    if (goal === undefined) continue;
    limbs[limb] = goal;
    if (goal.planted === true) plants[limb] = goal;
    if (kept === undefined || limb.endsWith("Arm")) open[limb] = goal;
  }
  if (Object.keys(limbs).length === 0 && laid.read.digits === undefined)
    return [];
  const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    fitHumanPosture(
      props.body,
      { posture: laid.read, pose: posed(props, on, kept), limbs: open },
      fits?.near(props.seconds) ?? {},
    );
  const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {
    ...fitted.seeds,
    ...kept?.seeds,
  };
  const clamped: IAutoMoviePose = props.body.projection(fitted.pose);
  const shown: IAutoMoviePose =
    bare !== undefined ||
    Object.keys(plants).length === 0 ||
    (laid.read.digits === undefined &&
      laid.read.rotation === undefined &&
      stands(fitted.pose, clamped, plants, seeds))
      ? clamped
      : refitHumanPosture(props.body, clamped, plants, nearPrepared(seeds))
          .pose;
  for (const joint of shown.joints) {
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
          plants,
          seeds,
          toes: {
            leftToes: bare.joints.leftToes,
            rightToes: bare.joints.rightToes,
          },
          share: laid.share,
        },
      ];
}

/*
 * The posture read as a pose, its legs at their prepared fit when it stands.
 */
function posed(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  kept: IAutoMovieMotionHumanPreparedFits.ILegs | undefined,
): IAutoMoviePose {
  return {
    skeleton: props.body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: props.body.skeleton.bones.map(
      ({ bone }: IAutoMovieBone, i: number): IAutoMovieJointPose =>
        kept?.joints[i] ?? {
          bone,
          flexion: posture.joints[bone]?.[0] ?? 0,
          abduction: posture.joints[bone]?.[1] ?? 0,
          twist: posture.joints[bone]?.[2] ?? 0,
        },
    ),
  };
}

/*
 * Whether the clamp left every planted limb as its fit wrote it.
 */
function stands(
  before: IAutoMoviePose,
  clamped: IAutoMoviePose,
  plants: IAutoMovieMotionHumanPosture["limbs"],
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
): boolean {
  return (
    HUMAN_POSTURE_LIMBS.every(
      (limb: AutoMovieHumanLimb): boolean =>
        plants[limb] === undefined || seeds[limb] !== undefined,
    ) &&
    before.joints.every((was: IAutoMovieJointPose, i: number): boolean => {
      const now: IAutoMovieJointPose | undefined = clamped.joints[i];
      return (
        !planted(was.bone, plants) ||
        (now?.bone === was.bone &&
          Object.is(now.flexion, was.flexion) &&
          Object.is(now.abduction, was.abduction) &&
          Object.is(now.twist, was.twist))
      );
    })
  );
}

/*
 * Whether a bone is a planted limb's own.
 */
function planted(
  bone: AutoMovieHumanoidBone,
  plants: IAutoMovieMotionHumanPosture["limbs"],
): boolean {
  return HUMAN_POSTURE_LIMBS.some(
    (limb: AutoMovieHumanLimb): boolean =>
      plants[limb] !== undefined && motionHumanChannel(bone) === limb,
  );
}
