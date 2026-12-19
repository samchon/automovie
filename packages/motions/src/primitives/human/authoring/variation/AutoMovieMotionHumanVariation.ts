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
import { AutoMovieMotionVariationCompiler } from "../../../../compiler/AutoMovieMotionVariationCompiler";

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
  ): IAutoMovieMotionHumanPhasesRanged {
    return { type: "range", ...props };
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
  ): IAutoMovieMotionHumanQuantityBetween {
    return { type: "between", ...props };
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
  ): IAutoMovieMotionHumanQuantityChoice {
    return { type: "choice", ...props };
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
  ): IAutoMovieMotionFrameTargetScattered {
    return { type: "scattered", of, scatter: { type: "region", ...props } };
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
  ): IAutoMovieMotionFrameTargetScattered {
    return { type: "scattered", of, scatter: { type: "deviation", ...props } };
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
  ): IAutoMovieMotionHumanPhasesAimed {
    return { type: "aimed", ...props };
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
  ): IAutoMovieMotionHumanPhasesTransport {
    return { type: "transport", ...props };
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
  ): IAutoMovieMotionHumanQuantityAnticipation {
    return { type: "anticipation", ...props };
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
  ): IAutoMovieMotionHumanQuantityReaction {
    return { type: "latency", ...props };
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
