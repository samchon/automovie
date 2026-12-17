import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPartJointLimits,
} from "@automovie/interface";

/** Declares joint ranges narrower than the body's own. */
export namespace AutoMovieMotionHumanLimits {
  /**
   * Narrow joints over an interval: a cast, a tight sleeve, an injury.
   *
   * Every other part of the action keeps within the narrowed ranges. Each one
   * lies within the body's own.
   *
   * @param props The narrowed ranges in clinical degrees and the interval.
   * @returns The narrowed ranges.
   */
  export function narrow<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanLimits.INarrow<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartJointLimits<Instant> {
    return { type: "jointLimits", props };
  }
}
