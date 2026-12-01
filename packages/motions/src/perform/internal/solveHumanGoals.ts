import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import type { IHumanLimbSeeds } from "../../compose/prepared/IHumanLimbSeeds";
import { fitHumanPosture } from "../../posture/internal/fitHumanPosture";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";
import { nearPrepared } from "./nearPrepared";

/*
 * Solve a posture's limb and digit goals on the body as its joints place it: an
 * arm placed at its seed, a leg continued from its own, both arms as one pair,
 * the digits last. Every joint is then clamped, and a planted limb the clamp
 * moved is placed on its goal again at the fit just solved, the last stage of
 * an animation system's foot placement (ozz-animation 744eb9d,
 * samples/foot_ik/sample_foot_ik.cc).
 *
 * Legs that hold still keep their fit.
 */
export function solveHumanGoals(
  body: IAutoMovieMotionHumanBody,
  props: solveHumanGoals.IProps,
): solveHumanGoals.ISolved {
  const open: IAutoMovieMotionHumanPosture["limbs"] = {};
  const plants: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = props.limbs[limb];
    if (goal === undefined) continue;
    if (goal.planted === true) plants[limb] = goal;
    if (props.legs === undefined || limb.endsWith("Arm")) open[limb] = goal;
  }
  const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    fitHumanPosture(
      body,
      { posture: props.read, pose: posed(body, props), limbs: open },
      props.near,
    );
  const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {
    ...fitted.seeds,
    ...props.legs?.seeds,
  };
  const clamped: IAutoMoviePose = body.projection(fitted.pose);
  return {
    plants,
    seeds,
    pose:
      !props.replant ||
      Object.keys(plants).length === 0 ||
      (props.read.digits === undefined &&
        props.read.rotation === undefined &&
        stands(fitted.pose, clamped, plants, seeds))
        ? clamped
        : refitHumanPosture(body, clamped, plants, nearPrepared(seeds)).pose,
  };
}

export namespace solveHumanGoals {
  /* What the goals are solved on. */
  export interface IProps {
    /* The body as its tracks left it. */
    posture: IAutoMovieMotionHumanPosture;

    /* What the posture track read, whose digit goals are fitted. */
    read: IAutoMovieMotionHumanPosture;

    /* The limbs' goals, turned into the world. */
    limbs: IAutoMovieMotionHumanPosture["limbs"];

    /* The seed each limb is solved from. */
    near: IAutoMovieMotionHumanResolveHumanPosture.INear;

    /* The legs' fit, where they hold still. */
    legs: IHumanLimbSeeds.ILegs | undefined;

    /* Whether a planted limb the clamp moved is placed again. */
    replant: boolean;
  }

  /* The goals solved. */
  export interface ISolved {
    /* The pose, clamped. */
    pose: IAutoMoviePose;

    /* The planted goals. */
    plants: IAutoMovieMotionHumanPosture["limbs"];

    /* Each limb's fit. */
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
  }
}

/*
 * The posture read as a pose, its legs at their prepared fit when it stands.
 */
function posed(
  body: IAutoMovieMotionHumanBody,
  { posture, legs }: solveHumanGoals.IProps,
): IAutoMoviePose {
  return {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: body.skeleton.bones.map(
      ({ bone }: IAutoMovieBone, i: number): IAutoMovieJointPose =>
        legs?.joints[i] ?? {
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
