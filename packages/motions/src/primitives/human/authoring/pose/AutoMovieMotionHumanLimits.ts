import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPartJointLimits,
} from "@automovie/interface";

/** Restrict a joint during part of an action. */
export namespace AutoMovieMotionHumanLimits {
  /**
   * Narrow joints over an interval: a cast, a tight sleeve, an injury.
   *
   * Every other part of the action keeps within the narrowed ranges. Each one
   * lies within the body's own.
   *
   * @param props The narrowed ranges in clinical degrees and the interval.
   * @returns The narrowed ranges.
   * @todo Waits for joint ranges that are narrowed for a time and read by every
   *   law of the act. Then this declaration plays as it stands; today the
   *   compiler refuses it.
   */
  export function narrow<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanLimits.INarrow<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartJointLimits<Instant> {
    return { type: "jointLimits", props };
  }
}
