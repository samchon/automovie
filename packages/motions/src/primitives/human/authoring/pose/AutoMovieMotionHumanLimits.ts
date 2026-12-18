import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPartJointLimits,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRange,
  IAutoMovieResult,
} from "@automovie/interface";

import { hatchJointLimits } from "../../../../internal/motion-compiler/coupled/hatchJointLimits";
import { prepareJointLimits } from "../../../../internal/motion-compiler/coupled/prepareJointLimits";
import { prepareHumanRangeLimit } from "../../../../internal/reach-range/prepareHumanRangeLimit";
import { readHumanLimits } from "../../../../internal/reach-range/readHumanLimits";

/** Declares joint ranges narrower than the body's own, and reads the body's own. */
export namespace AutoMovieMotionHumanLimits {
  /**
   * One clinical range limit of a joint, in degrees.
   *
   * @param props The bone and the motion.
   * @returns The limit, or null where the joint has no such range.
   */
  export function limit(
    props: IAutoMovieMotionHumanRange.ILimit,
  ): number | null {
    return prepareHumanRangeLimit(props.bone)(props.motion);
  }

  /**
   * The body's joint ranges.
   *
   * @param context The occurrence's context.
   * @returns The ranges of every joint.
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanLimits {
    return readHumanLimits(context);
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
  ): IAutoMovieMotionHumanPartJointLimits<Instant>;

  /**
   * Prepare the narrowed ranges now, in an action's context, through the
   * compiler's joint-limit service. Findings are addressed under `jointLimits`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the narrowed ranges and the interval.
   * @returns The prepared limits, or a refusal with no part.
   */
  export function narrow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanLimits.INarrow<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function narrow<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | Omit<IAutoMovieMotionHumanLimits.INarrow<Instant>, "phases">,
    props?: IAutoMovieMotionHumanLimits.INarrow<Instant>,
  ):
    | IAutoMovieMotionHumanPartJointLimits<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "jointLimits",
        props: first as Omit<IAutoMovieMotionHumanLimits.INarrow<Instant>, "phases">,
      };
    const { phases, ...rest } = props;
    return prepareJointLimits(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      hatchJointLimits({ type: "jointLimits", props: rest }, { path: "jointLimits" }),
    );
  }
}
