import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetScattered,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanQuantityAnticipation,
  IAutoMovieMotionHumanQuantityBetween,
  IAutoMovieMotionHumanQuantityChoice,
  IAutoMovieMotionHumanQuantityFault,
  IAutoMovieMotionHumanQuantityReaction,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_VARIATION_FREE } from "../../../../internal/seeded-variation/HUMAN_VARIATION_FREE";
import { HUMAN_VARIATION_MECHANISMS } from "../../../../internal/seeded-variation/HUMAN_VARIATION_MECHANISMS";
import { HUMAN_VARIATION_POINT } from "../../../../internal/seeded-variation/HUMAN_VARIATION_POINT";
import { HUMAN_VARIATION_STROKES } from "../../../../internal/seeded-variation/HUMAN_VARIATION_STROKES";
import { HUMAN_VARIATION_STYLE } from "../../../../internal/seeded-variation/HUMAN_VARIATION_STYLE";
import { chooseHumanVariation } from "../../../../internal/seeded-variation/chooseHumanVariation";
import { drawHumanVariationBetween } from "../../../../internal/seeded-variation/drawHumanVariationBetween";
import { humanVariationStrike } from "../../../../internal/seeded-variation/humanVariationStrike";
import { motionHumanVariation } from "../../../../internal/seeded-variation/motionHumanVariation";
import { varyHumanAccuracy } from "../../../../internal/seeded-variation/varyHumanAccuracy";
import { varyHumanAnticipation } from "../../../../internal/seeded-variation/varyHumanAnticipation";
import { varyHumanOffset } from "../../../../internal/seeded-variation/varyHumanOffset";
import { varyHumanQuantity } from "../../../../internal/seeded-variation/varyHumanQuantity";
import { varyHumanReaction } from "../../../../internal/seeded-variation/varyHumanReaction";
import { varyHumanSubmovements } from "../../../../internal/seeded-variation/varyHumanSubmovements";
import { varyHumanTransport } from "../../../../internal/seeded-variation/varyHumanTransport";
import { AutoMovieMotionVariationCompiler } from "../../../compiler/AutoMovieMotionVariationCompiler";

/**
 * Declares the numbers and places that skill, style and chance vary from one
 * performance of an action to the next.
 *
 * Give the returned declaration where an operation takes a number, a phase
 * length or a target. The compiler settles it at the performer's skill, once
 * for each occurrence and key. The same seed gives the same value, and an act
 * is never refused because of its seed.
 *
 * State a measured quantity as its cited novice-to-elite range. A discipline
 * replaces the generic ranges of {@link mechanisms} with those its own studies
 * measured (`IAutoMovieMotionHumanVariation.IDiscipline`).
 *
 * @example
 *   const amplitude: IAutoMovieMotionHumanPhasesRanged =
 *     AutoMovieMotionHumanVariation.quantity({
 *       range: {
 *         key: "strike.amplitude",
 *         novice: 0.3,
 *         elite: 0.22,
 *         unit: "m",
 *         source: {
 *           type: "provisional",
 *           missing: "a measured novice and elite hammer stroke amplitude",
 *         },
 *         scatter: [0.12, 0.03],
 *       },
 *     });
 */
export namespace AutoMovieMotionHumanVariation {
  /**
   * Generic skill ranges used when a discipline omits a mechanism or reaction
   * band.
   *
   * Each entry records its unit, skill axis and source. The reaction ranges
   * give simple reaction times in seconds for sight, hearing and touch.
   *
   * @returns A fresh copy of the ranges; editing it changes no reading.
   */
  export function mechanisms(): IAutoMovieMotionHumanVariation.IMechanismRanges {
    return structuredClone(HUMAN_VARIATION_MECHANISMS);
  }

  /** The smallest target width an aimed movement is timed for, in metres. */
  export const POINT: number = HUMAN_VARIATION_POINT;

  /** The endpoint tolerance of a movement in free space, in metres. */
  export const FREE: number = HUMAN_VARIATION_FREE;

  /**
   * The share of a quantity's scatter variance that belongs to the performer
   * and stays the same in every repeat.
   */
  export const STYLE: number = HUMAN_VARIATION_STYLE;

  /** The most submovements an aimed movement takes, its first one included. */
  export const STROKES: number = HUMAN_VARIATION_STROKES;

  /**
   * Declare a measured quantity by its range across skill, such as a stroke's
   * amplitude or a hold.
   *
   * Use a shared default (`AutoMovieMotionHumanDefaults`) for a number that does
   * not differ with skill.
   *
   * @param props The range, and the skill or repeat to settle it at.
   * @returns The quantity.
   */
  export function quantity(
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanPhasesRanged;

  /**
   * Settle a measured quantity at this occurrence's skill and draws.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The range, and the skill or repeat to settle it at.
   * @returns The value and its use.
   */
  export function quantity(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanVariation.IQuantified;

  export function quantity(
    first: IAutoMovieMotionHumanVariation.IQuantity | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanPhasesRanged | IAutoMovieMotionHumanVariation.IQuantified {
    return props === undefined
      ? { type: "range", ...(first as IAutoMovieMotionHumanVariation.IQuantity) }
      : varyHumanQuantity(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare a quantity drawn evenly between two authored bounds, such as a hold
   * of 1.6 to 2.1 seconds.
   *
   * @param props The key, the bounds and their source.
   * @returns The quantity.
   */
  export function between(
    props: IAutoMovieMotionHumanVariation.IBetween,
  ): IAutoMovieMotionHumanQuantityBetween;

  /**
   * Draw a quantity evenly between two authored bounds for this occurrence.
   *
   * @param context The occurrence's context, whose draws apply.
   * @param props The key, the bounds and their source.
   * @returns The value and its use, or a refusal of the bounds.
   */
  export function between(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IBetween,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IQuantified, IAutoMovieMotionError, null>;

  export function between(
    first: IAutoMovieMotionHumanVariation.IBetween | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IBetween,
  ):
    | IAutoMovieMotionHumanQuantityBetween
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.IQuantified, IAutoMovieMotionError, null> {
    return props === undefined
      ? { type: "between", ...(first as IAutoMovieMotionHumanVariation.IBetween) }
      : drawHumanVariationBetween(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare a quantity drawn from weighted options, such as how many times a
   * listener nods.
   *
   * @param props The key, the options with their weights, and their source.
   * @returns The quantity.
   */
  export function choice(
    props: IAutoMovieMotionHumanVariation.IChoice,
  ): IAutoMovieMotionHumanQuantityChoice;

  /**
   * Draw one of weighted options for this occurrence.
   *
   * @param context The occurrence's context, whose draws apply.
   * @param props The key, the options with their weights, and their source.
   * @returns The value and its use, or a refusal of the options.
   */
  export function choice(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IChoice,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IQuantified, IAutoMovieMotionError, null>;

  export function choice(
    first: IAutoMovieMotionHumanVariation.IChoice | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IChoice,
  ):
    | IAutoMovieMotionHumanQuantityChoice
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.IQuantified, IAutoMovieMotionError, null> {
    return props === undefined
      ? { type: "choice", ...(first as IAutoMovieMotionHumanVariation.IChoice) }
      : chooseHumanVariation(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare where a strike aimed at a body region lands within it.
   *
   * @param of The region's own target.
   * @param props The region's radius, the limb's scatter, the travel, the key
   *   and the manner.
   * @returns The target to strike.
   */
  export function strike(
    of: IAutoMovieMotionFrameTarget,
    props: IAutoMovieMotionHumanVariation.IStrikeDraw,
  ): IAutoMovieMotionFrameTargetScattered;

  /**
   * Draw where a strike lands within its region for this occurrence.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The region's radius, the limb's scatter, the travel, the key
   *   and the manner.
   * @returns The tangent offset, or a refusal of the manner.
   */
  export function strike(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IStrikeDraw,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.ITangent, IAutoMovieMotionError, null>;

  export function strike(
    first: IAutoMovieMotionFrameTarget | IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IStrikeDraw,
  ):
    | IAutoMovieMotionFrameTargetScattered
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.ITangent, IAutoMovieMotionError, null> {
    if ("type" in first)
      return { type: "scattered", of: first, scatter: { type: "region", ...props } };
    const source: ReturnType<typeof motionHumanVariation> = motionHumanVariation(
      first,
      props.manner,
    );
    return source.success
      ? { ...source, value: humanVariationStrike(source.value, props.key, props) }
      : source;
  }

  /**
   * Declare a place that each performance misses by a little: an aimed hand's
   * error, a released prop's scatter, a landing's spread.
   *
   * @param of The place aimed at.
   * @param props The key, the deviation, its bound and the dimensions.
   * @returns The target to aim at.
   */
  export function offset(
    of: IAutoMovieMotionFrameTarget,
    props: IAutoMovieMotionHumanVariation.IOffset,
  ): IAutoMovieMotionFrameTargetScattered;

  /**
   * Draw a seeded offset around a nominal value for this occurrence.
   *
   * @param context The occurrence's context, whose draws apply.
   * @param props The key, the deviation, its bound and the dimensions.
   * @returns The offset, or a refusal of the deviation.
   */
  export function offset(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IOffset,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IOffsetted, IAutoMovieMotionError, null>;

  export function offset(
    first: IAutoMovieMotionFrameTarget | IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IOffset,
  ):
    | IAutoMovieMotionFrameTargetScattered
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.IOffsetted, IAutoMovieMotionError, null> {
    return "type" in first
      ? { type: "scattered", of: first, scatter: { type: "deviation", ...props } }
      : varyHumanOffset(first, props);
  }

  /**
   * Declare how strongly a discipline's fault shows, such as a guard that drops
   * after a punch.
   *
   * Use it as the peak of the movement that shows the fault at full strength.
   *
   * @param props The fault's key, and the discipline or skill to settle it at.
   * @returns The quantity, from 0 to 1.
   */
  export function fault(
    props: IAutoMovieMotionHumanVariation.IFaultProps,
  ): IAutoMovieMotionHumanQuantityFault {
    return { type: "fault", ...props };
  }

  /**
   * Declare a phase as long as a movement that stops on a target of a given
   * size.
   *
   * @param props The travel and the target's width.
   * @returns The phase's length.
   */
  export function accuracy(
    props: Omit<IAutoMovieMotionHumanPhasesAimed, "type">,
  ): IAutoMovieMotionHumanPhasesAimed;

  /**
   * Settle an aimed movement's time and endpoint scatter at this occurrence's
   * skill.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The travel and the target's width.
   * @returns The movement's time and scatter, or a refusal of the travel.
   */
  export function accuracy(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAccuracy,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IAccurate, IAutoMovieMotionError, null>;

  export function accuracy(
    first: Omit<IAutoMovieMotionHumanPhasesAimed, "type"> | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IAccuracy,
  ):
    | IAutoMovieMotionHumanPhasesAimed
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.IAccurate, IAutoMovieMotionError, null> {
    return props === undefined
      ? { type: "aimed", ...(first as Omit<IAutoMovieMotionHumanPhasesAimed, "type">) }
      : varyHumanAccuracy(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare a phase as long as a movement in free space, with no target to stop
   * on.
   *
   * @param props The travel.
   * @returns The phase's length.
   */
  export function transport(
    props: Omit<IAutoMovieMotionHumanPhasesTransport, "type">,
  ): IAutoMovieMotionHumanPhasesTransport;

  /**
   * Settle a free movement's time at this occurrence's skill.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The travel.
   * @returns The movement's time, or a refusal of the travel.
   */
  export function transport(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAccuracy,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IAccurate, IAutoMovieMotionError, null>;

  export function transport(
    first: Omit<IAutoMovieMotionHumanPhasesTransport, "type"> | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IAccuracy,
  ):
    | IAutoMovieMotionHumanPhasesTransport
    | IAutoMovieResult<IAutoMovieMotionHumanVariation.IAccurate, IAutoMovieMotionError, null> {
    return props === undefined
      ? { type: "transport", ...(first as Omit<IAutoMovieMotionHumanPhasesTransport, "type">) }
      : varyHumanTransport(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare how long before a movement the performer prepares its posture, or
   * rests the gaze on its target.
   *
   * @param props What prepares, and the discipline or skill to settle it at.
   * @returns The quantity, in seconds.
   */
  export function anticipation(
    props: Omit<IAutoMovieMotionHumanQuantityAnticipation, "type">,
  ): IAutoMovieMotionHumanQuantityAnticipation;

  /**
   * Settle how long before a movement the performer prepares, at this
   * occurrence's skill.
   *
   * @param context The occurrence's context, whose skill applies.
   * @param props What prepares, and the discipline or skill to settle it at.
   * @returns The lead in seconds and its use.
   */
  export function anticipation(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAnticipation,
  ): IAutoMovieMotionHumanVariation.IAnticipated;

  export function anticipation(
    first:
      | Omit<IAutoMovieMotionHumanQuantityAnticipation, "type">
      | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IAnticipation,
  ): IAutoMovieMotionHumanQuantityAnticipation | IAutoMovieMotionHumanVariation.IAnticipated {
    return props === undefined
      ? {
          type: "anticipation",
          ...(first as Omit<IAutoMovieMotionHumanQuantityAnticipation, "type">),
        }
      : varyHumanAnticipation(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Declare how long a performer takes to answer a stimulus: a partner's move,
   * a word of command or a push.
   *
   * Name the sense and the stimulus, and number further reactions to the same
   * stimulus with `repeat`. State seconds instead for an answer that anticipates
   * its stimulus.
   *
   * @param props The sense, the stimulus and its repeat.
   * @returns The quantity, in seconds.
   */
  export function reaction(
    props: IAutoMovieMotionHumanVariation.IReaction,
  ): IAutoMovieMotionHumanQuantityReaction;

  /**
   * Settle how long a performer takes to answer a stimulus, at this
   * occurrence's skill and draws.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The sense, the stimulus and its repeat.
   * @returns The latency in seconds and its use.
   */
  export function reaction(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IReaction,
  ): IAutoMovieMotionHumanVariation.IReacted;

  export function reaction(
    first: IAutoMovieMotionHumanVariation.IReaction | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanVariation.IReaction,
  ): IAutoMovieMotionHumanQuantityReaction | IAutoMovieMotionHumanVariation.IReacted {
    return props === undefined
      ? { type: "latency", ...(first as IAutoMovieMotionHumanVariation.IReaction) }
      : varyHumanReaction(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Split an aimed movement into its submovements at this occurrence's skill.
   *
   * @param context The occurrence's context, whose skill and draws apply.
   * @param props The movement.
   * @returns The submovements, or a refusal of the movement.
   */
  export function submovements(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.ISubmovements,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.IMovement, IAutoMovieMotionError, null> {
    return varyHumanSubmovements(context, props);
  }

  /** Declare a chain without reading the occurrence's skill. */
  export function coordination(
    props: IAutoMovieMotionHumanVariation.ICoordination,
  ): IAutoMovieMotionHumanVariation.ICoordinationQuery;
  /**
   * How a performer recruits a chain of segments, proximal to distal: each
   * segment's gain and delay, and the coupling, at this occurrence's skill.
   *
   * @param context The occurrence's context, whose skill applies.
   * @param props The chain's segment count, its duration, and the discipline
   *   or skill.
   * @returns The gains, delays and coupling, or a refusal of the chain.
   */
  export function coordination(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.ICoordination,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariation.ICoordinated, IAutoMovieMotionError, null>;
  export function coordination(
    ...args: [IAutoMovieMotionHumanVariation.ICoordination] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVariation.ICoordination]
  ): IAutoMovieMotionHumanVariation.ICoordinationQuery | IAutoMovieResult<IAutoMovieMotionHumanVariation.ICoordinated, IAutoMovieMotionError, null> {
    return args.length === 1
      ? { type: "coordination", props: args[0] }
      : AutoMovieMotionVariationCompiler.compile(coordination(args[1]))(args[0]);
  }

  /** Declare a measured cohort without reading the performer's body. */
  export function profile(
    props: IAutoMovieMotionHumanVariationProfile,
  ): IAutoMovieMotionHumanVariation.IProfileQuery;
  /**
   * A body type's measured comfortable gait, stoop, width, speed and
   * proportions, bound to the performer's body.
   *
   * @param context The occurrence's context, whose body applies.
   * @param props The cohort: its kind and its age, week or BMI.
   * @returns The profile, or a refusal for a cohort no study measured.
   */
  export function profile(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariationProfile,
  ): IAutoMovieResult<IAutoMovieMotionHumanVariationProfiled, IAutoMovieMotionError, null>;
  export function profile(
    ...args: [IAutoMovieMotionHumanVariationProfile] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVariationProfile]
  ): IAutoMovieMotionHumanVariation.IProfileQuery | IAutoMovieResult<IAutoMovieMotionHumanVariationProfiled, IAutoMovieMotionError, null> {
    return args.length === 1
      ? { type: "profile", props: args[0] }
      : AutoMovieMotionVariationCompiler.compile(profile(args[1]))(args[0]);
  }
}
