import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPartJointLimits,
  IAutoMovieMotionHumanRange,
} from "@automovie/interface";

import { AutoMovieMotionPoseCompiler } from "../../../../compiler/AutoMovieMotionPoseCompiler";

/** Declares joint ranges narrower than the body's own, and reads the body's own. */
export namespace AutoMovieMotionHumanLimits {
  /**
   * One clinical range limit of a joint, in degrees, as the pose compiler reads
   * it.
   *
   * @param props The bone and the motion.
   * @returns The limit, or null where the joint has no such range.
   */
  export function limit(
    props: IAutoMovieMotionHumanRange.ILimit,
  ): number | null {
    return AutoMovieMotionPoseCompiler.compile({ type: "limit" })(props);
  }

  /**
   * The body's joint ranges, as the pose compiler reads them.
   *
   * @param context The occurrence's context.
   * @returns The ranges of every joint.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanLimits {
    return AutoMovieMotionPoseCompiler.compile({ type: "limits" })(context);
  }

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
