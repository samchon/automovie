import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../internal/body-kinematics/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareFitHumanPosture } from "../../internal/body-kinematics/prepareFitHumanPosture";

/*
 * Solve a posture's limb and digit goals on the body as its joints place it: an
 * arm placed at its seed, a leg continued from its own, both arms as one pair,
 * the digits last.
 *
 * Legs that hold still keep their fit.
 */
export function prepareSolveHumanGoals(
  body: IAutoMovieMotionHumanBody,
  ownedPairJoints: boolean,
): (props: prepareSolveHumanGoals.IProps) => prepareSolveHumanGoals.ISolved {
  const limbs: readonly ILimb[] = HUMAN_POSTURE_LIMBS.map(
    (limb: AutoMovieHumanLimb): ILimb => ({
      limb,
      arm: limb === "leftArm" || limb === "rightArm",
    }),
  );
  const pose: ReturnType<typeof preparePosed> = preparePosed(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body, undefined, {
      assembled: true,
      ownedPairJoints,
    });
  return (
    props: prepareSolveHumanGoals.IProps,
  ): prepareSolveHumanGoals.ISolved => {
    const open: IAutoMovieMotionHumanPosture["limbs"] = {};
    const plants: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, arm } of limbs) {
      const goal: IAutoMovieHumanLimbGoal | undefined = props.limbs[limb];
      if (goal === undefined) continue;
      if (goal.planted === true) plants[limb] = goal;
      if (props.legs === undefined || arm) open[limb] = goal;
    }
    const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      fit(
        {
          posture: props.read,
          pose: pose(props.posture, props.legs),
          limbs: open,
        },
        props.near,
      );
    return {
      plants,
      seeds: { ...fitted.seeds, ...props.legs?.seeds },
      pose: fitted.pose,
    };
  };
}

export namespace prepareSolveHumanGoals {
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
    legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined;
  }

  /* The goals solved. */
  export interface ISolved {
    /* The pose, its limbs as their fits wrote them. */
    pose: IAutoMoviePose;

    /* The planted goals. */
    plants: IAutoMovieMotionHumanPosture["limbs"];

    /* Each limb's fit. */
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
  }
}

/*
 * A limb, and whether it is an arm.
 */
interface ILimb {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* Whether it is an arm. */
  arm: boolean;
}

/*
 * The posture read as a pose, its legs at their prepared fit when it stands.
 */
function preparePosed(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined,
) => IAutoMoviePose {
  const { id, bones }: IAutoMovieMotionHumanBody["skeleton"] = body.skeleton;
  return (
    posture: IAutoMovieMotionHumanPosture,
    legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined,
  ): IAutoMoviePose => ({
    skeleton: id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: bones.map(
      ({ bone }: IAutoMovieBone, i: number): IAutoMovieJointPose =>
        legs?.joints[i] ?? {
          bone,
          flexion: posture.joints[bone]?.[0] ?? 0,
          abduction: posture.joints[bone]?.[1] ?? 0,
          twist: posture.joints[bone]?.[2] ?? 0,
        },
    ),
  });
}
