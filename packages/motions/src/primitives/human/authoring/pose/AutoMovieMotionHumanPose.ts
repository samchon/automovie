import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { GET_UP_POSES } from "../../../../internal/floor-support/recovery/GET_UP_POSES";
import { LIE_DOWN_POSES } from "../../../../internal/floor-support/recovery/LIE_DOWN_POSES";
import { posePrepareRest } from "../../../../internal/pose/posePrepareRest";

/**
 * Declares whole-body shapes, angles added over the body, and the path of a
 * body off its feet.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. Prefer the primitive that names the mechanism,
 * since it keeps contacts for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`, a moving hand `AutoMovieMotionHumanReach`.
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * The joint angles of the stages a body passes through as it rises.
   *
   * Clinical degrees by bone, provisional. `halfKneel` leads with the right knee.
   *
   * @returns Fresh angles by stage.
   */
  export function risingAngles(): Record<
    IAutoMovieMotionHumanGetUp.Stage,
    IAutoMovieMotionHumanJoints.Angles
  > {
    return {
      sit: structuredClone(GET_UP_POSES.sit.joints),
      squat: structuredClone(GET_UP_POSES.squat.joints),
      prone: structuredClone(GET_UP_POSES.prone.joints),
      quadruped: structuredClone(GET_UP_POSES.quadruped.joints),
      halfKneel: structuredClone(GET_UP_POSES.halfKneel.joints),
      stood: structuredClone(GET_UP_POSES.stood.joints),
    };
  }

  /**
   * The joint angles of a body lying on its back, its front or either side.
   *
   * Clinical degrees by bone, provisional.
   *
   * @returns Fresh angles by posture.
   */
  export function lyingAngles(): Record<
    "supine" | "prone" | "lateralLeft" | "lateralRight",
    IAutoMovieMotionHumanJoints.Angles
  > {
    return {
      supine: structuredClone(LIE_DOWN_POSES.supine.joints),
      prone: structuredClone(LIE_DOWN_POSES.prone.joints),
      lateralLeft: structuredClone(LIE_DOWN_POSES.lateralLeft.joints),
      lateralRight: structuredClone(LIE_DOWN_POSES.lateralRight.joints),
    };
  }

  /**
   * Pass through whole-body postures stated in the world, over the entry or in a
   * moving frame.
   *
   * The body stops at the first and last keys and at keys marked `stop`. With
   * `support`, whatever part is lowest rests on that surface.
   *
   * @param props The postures, the channels they write, the surface they rest
   *   on and the bone they place.
   * @returns The keyed postures.
   */
  export function keys<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant> {
    return { type: "poseKeys", props };
  }

  /**
   * Pass through body shapes stated over the entry, with or without supports.
   *
   * Declare a supported exercise as the action's base. Carry a load in the same
   * action with `AutoMovieMotionHumanCustody.carry`.
   *
   * @param props The shapes and the contacts that bear the body.
   * @returns The supported body, or the shapes alone when nothing bears them.
   */
  export function exercise<Instant extends string>(
    props: IAutoMovieMotionHumanPose.IExercise<Instant>,
  ):
    | IAutoMovieMotionHumanPartSupport<Instant>
    | IAutoMovieMotionHumanPartPoseKeys<Instant> {
    const { keys, support }: typeof props = props;
    if (support !== undefined)
      return { type: "support", props: { ...support, keys } };
    return {
      type: "poseKeys",
      props: {
        frame: "entry",
        keys: keys.map(({ time, posture: { lift, ...shape }, stop }) => ({
          time,
          lift,
          stop,
          posture: { ...shape, root: { x: 0, y: 0, z: 0 }, limbs: {} },
        })),
      },
    };
  }

  /**
   * Add joint angles over whatever the body already does: a startle, a flinch.
   *
   * @param props The interval and the added clinical angles in degrees, each
   *   fixed or a range read at the performer's skill.
   * @returns The added angles.
   */
  export function add<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartAdd<Instant> {
    return { type: "add", props };
  }

  /**
   * Carry the root through placements with no foot planted: a fall, a tip.
   *
   * Other parts drive the joints. Give a somersault or a twist as the posture's
   * whole-body `rotation`.
   *
   * @param props The postures whose roots are kept, with a velocity where the
   *   body is pushed, and the frame they are stated in.
   * @returns The root's path.
   */
  export function root<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases" | "channels">,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant> {
    return { type: "poseKeys", props: { ...props, channels: ["root"] } };
  }

  /**
   * Measure the root height at which a posture rests on a level support.
   *
   * Place an entry posture with it. Inside an action, give `keys` the support.
   *
   * @param context The performer's occurrence.
   * @param props The support.
   * @returns The reader of the world height, or the support's finding.
   */
  export function prepareRest(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanPose.IRest, "posture">,
  ): IAutoMovieResult<(posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null> {
    return posePrepareRest(context, props);
  }
}
