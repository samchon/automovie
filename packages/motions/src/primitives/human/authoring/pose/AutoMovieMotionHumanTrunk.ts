import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPartTrunkHead,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareAuthoredHumanTrunkLean } from "../../../../internal/trunk-authoring/prepareAuthoredHumanTrunkLean";
import { prepareAuthoredHumanTrunkTurn } from "../../../../internal/trunk-authoring/prepareAuthoredHumanTrunkTurn";
import { prepareHumanTrunkWithinReach } from "../../../../internal/trunk-clearance/prepareHumanTrunkWithinReach";
import { prepareAuthoredHumanTrunkCrouch } from "../../../../internal/trunk-crouch/prepareAuthoredHumanTrunkCrouch";
import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";

/**
 * Declares how the trunk moves over planted feet.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. The planted legs keep their feet throughout, and
 * a part's `prepares` instant opens it early by the performer's postural lead.
 *
 * Hold the centre of mass over the feet under a limb held out with
 * `AutoMovieMotionHumanBalance.keep`. Carry a body off its feet with
 * `AutoMovieMotionHumanPose.root`.
 */
export namespace AutoMovieMotionHumanTrunk {
  /**
   * Lean the trunk along a direction, or as little as keeps goals within reach.
   *
   * Give `toward` with `angle` for a stated lean, `toward` with `shift` for a
   * weight shift with the trunk upright, and `within` for the goals the lean
   * must keep within reach.
   *
   * @param props The interval, the direction and angle, how pelvis and spine
   *   share the lean, and the goals kept within reach.
   * @returns The lean.
   */
  export function lean<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant>;

  /**
   * Prepare the lean now, in an action's context.
   *
   * @param context The occurrence's context.
   * @param props The phases, the interval, the direction and angle, the share
   *   and the goals kept within reach.
   * @returns The prepared lean, or a refusal with no part.
   */
  export function lean<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function lean<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">,
    props?: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant> | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "trunkLean",
        props: first as Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">,
      };
    return prepareAuthoredHumanTrunkLean<Instant>(
      first as IAutoMovieMotionHumanActionContext,
      props,
    );
  }

  /**
   * Lean the trunk by the least forward hinge about the hip joints that keeps
   * every goal of an act within reach.
   *
   * @param context The occurrence's context.
   * @param props The leans the act's parts ask for.
   * @returns The prepared lean, or a refusal with no part.
   */
  export function within(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IWithin,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return prepareHumanTrunkWithinReach(context, props);
  }

  /**
   * Bow from the hips with the legs and the spine held.
   *
   * @param props The interval, the forward pitch in degrees and the hips'
   *   travel back in metres.
   * @returns The bow, a forward lean about the hip joints alone.
   */
  export function bow<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.IBow<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkLean<Instant> {
    const { back, ...lean }: typeof props = props;
    return {
      type: "trunkLean",
      props: {
        ...lean,
        toward: { type: "heading", azimuth: 0 },
        share: "hips",
        ...(back === undefined ? {} : { shift: AutoMovieMotionCompiler.measure({ kind: "axis", distance: back, direction: "negative" }) }),
      },
    };
  }

  /**
   * Turn the trunk about the vertical by a yaw, or toward a target.
   *
   * @param props The interval, the yaw or target, and whether the head keeps
   *   facing where it did.
   * @returns The turn.
   */
  export function turn<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ITurn<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkTurn<Instant>;

  /**
   * Prepare the turn now, in an action's context.
   *
   * @param context The occurrence's context.
   * @param props The phases, the interval, the yaw or target and the head.
   * @returns The prepared turn, or a refusal with no part.
   */
  export function turn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function turn<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | Omit<IAutoMovieMotionHumanTrunk.ITurn<Instant>, "phases">,
    props?: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
  ): IAutoMovieMotionHumanPartTrunkTurn<Instant> | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "trunkTurn",
        props: first as Omit<IAutoMovieMotionHumanTrunk.ITurn<Instant>, "phases">,
      };
    return prepareAuthoredHumanTrunkTurn<Instant>(
      first as IAutoMovieMotionHumanActionContext,
      props,
    );
  }

  /**
   * Sink the hips into the knees with the trunk inclined over them.
   *
   * Give the depth as a knee flexion so one depth fits every body (about 100
   * degrees for a parallel squat and 150 for a deep one, Escamilla 2001), or in
   * metres when the height matters.
   *
   * @param props The interval, the depth, the inclination in degrees and the
   *   planted legs.
   * @returns The crouch.
   */
  export function crouch<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkCrouch<Instant>;

  /**
   * Prepare the crouch now, in an action's context.
   *
   * @param context The occurrence's context.
   * @param props The phases, the interval, the depth, the inclination and the
   *   planted legs.
   * @returns The prepared crouch, or a refusal with no part.
   */
  export function crouch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function crouch<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">,
    props?: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  ): IAutoMovieMotionHumanPartTrunkCrouch<Instant> | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "trunkCrouch",
        props: first as Omit<IAutoMovieMotionHumanTrunk.ICrouch<Instant>, "phases">,
      };
    return prepareAuthoredHumanTrunkCrouch<Instant>(
      first as IAutoMovieMotionHumanActionContext,
      props,
    );
  }

  /**
   * Bring a point of the head onto a goal: a kiss, a chin on a shoulder.
   *
   * @param props The head point and its goal, the instants it leaves, meets,
   *   holds and returns, and what else of the body may help.
   * @returns The head's contact.
   */
  export function head<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrunk.IHead<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTrunkHead<Instant> {
    return { type: "trunkHead", props };
  }
}
