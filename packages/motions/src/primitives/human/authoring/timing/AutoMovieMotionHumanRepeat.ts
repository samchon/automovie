import type {
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanRepeatOrbit,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";

/**
 * Repeats a stroke a whole number of times over a window: a wave, a hammer, a
 * saw, a stir, a screwdriver's twist, a nod.
 *
 * Use it over a hand that already holds the stroke's start, or for joints such
 * as a nodding neck. When the hand must travel to the stroke and back, state
 * the stroke as a stage of `AutoMovieMotionHumanReach.arm` instead. The
 * performer's skill varies the cycles from one to the next.
 */
export namespace AutoMovieMotionHumanRepeat {
  /** The bones and signed shares of their clinical excursion. */
  export interface IJointOrbit extends Omit<
    IAutoMovieMotionHumanRepeatOrbit,
    "type"
  > {}

  /**
   * Declare a stroke repeated `count` times from `start` to `end`.
   *
   * With an `events` prefix, each cycle names its decisive point `<events><n>`,
   * counted from 1: a pivot's landing, or the turn of any other stroke.
   *
   * @param props The stroke, its point, the count, the window and the events.
   * @returns The operation.
   * @todo Waits for a cycle of any track repeated over a window, whose turns are
   *   named instants. Then the strokes of joints, a circle, an aim, a slide, a
   *   twist, a pivot and a trace play here as they stand, and `events` with them.
   *   Today one hand between two places plays, without events; `Reach.arm` plays a
   *   twist, a pivot and a trace as its stage.
   */
  export function of<Instant extends string>(
    props: IAutoMovieMotionHumanPartOf<Instant>["props"],
  ): IAutoMovieMotionHumanPartOf<Instant> {
    return { type: "of", props };
  }

  /**
   * Declare a phase as long as a repeated stroke takes at its pace or with its
   * seconds per cycle.
   *
   * @param operation The repeated stroke; compose the same object.
   * @returns The phase's length.
   */
  export function length(
    operation: IAutoMovieMotionHumanPartOf,
  ): IAutoMovieMotionHumanOperationLength {
    return AutoMovieMotionHumanPhases.lengthOf(operation);
  }

  /**
   * Declare the cycle of bones that circle through shares of their clinical
   * ranges, as a neck or a shoulder rolls.
   *
   * @param props The bones and the signed share of each axis.
   * @returns The stroke to repeat.
   * @todo Waits for joints led through shares of their own ranges on a repeated
   *   cycle. Then this stroke plays as it stands; today the compiler refuses it.
   */
  export function jointOrbit(
    props: IJointOrbit,
  ): IAutoMovieMotionHumanRepeatOrbit {
    return { type: "orbit", ...props };
  }
}
