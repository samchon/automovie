import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanRepeatOrbit,
  IAutoMovieResult,
} from "@automovie/interface";

import { timeHumanStrokes } from "../../../../internal/motion-compiler/timing/timeHumanStrokes";
import { prepareHumanRepeatedStroke } from "../../../../internal/repeat-placement/prepareHumanRepeatedStroke";
import { readHumanRepeatStart } from "../../../../internal/repeat-placement/readHumanRepeatStart";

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
  export interface IJointOrbit extends Omit<IAutoMovieMotionHumanRepeatOrbit, "type"> {}

  /**
   * Declare a stroke repeated `count` times from `start` to `end`.
   *
   * With an `events` prefix, each cycle names its decisive point `<events><n>`,
   * counted from 1: a pivot's landing, or the turn of any other stroke.
   *
   * @param props The stroke, its point, the count, the window and the events.
   * @returns The operation.
   */
  export function of<Instant extends string>(
    props: IAutoMovieMotionHumanPartOf<Instant>["props"],
  ): IAutoMovieMotionHumanPartOf<Instant>;

  /**
   * Prepare a stroke repeated `count` times now, in an action's context.
   *
   * @param context The occurrence's context.
   * @param props The phases, the stroke, its point, the count, the window, the
   *   envelope and the events prefix.
   * @returns The part, or a refusal with no part.
   */
  export function of<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  export function of<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | IAutoMovieMotionHumanPartOf<Instant>["props"],
    props?: IAutoMovieMotionHumanRepeat.IOf<Instant>,
  ):
    | IAutoMovieMotionHumanPartOf<Instant>
    | IAutoMovieResult<
        IAutoMovieMotionHumanPreparedPart,
        IAutoMovieMotionError,
        IAutoMovieMotionHumanPreparedPart | null
      > {
    if (props === undefined)
      return {
        type: "of",
        props: first as IAutoMovieMotionHumanPartOf<Instant>["props"],
      };
    return prepareHumanRepeatedStroke(
      first as IAutoMovieMotionHumanActionContext,
      props,
    );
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
  ): IAutoMovieMotionHumanOperationLength;

  /**
   * How long a stroke repeated `count` times lasts in seconds, read now in an
   * action's context: the compiler's stroke timing.
   *
   * @param context The occurrence's context.
   * @param props The stroke, its point, the count and its pace or cycle seconds.
   * @returns The duration in seconds, or a refusal with no duration.
   */
  export function length(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.ILength,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null>;

  export function length(
    first: IAutoMovieMotionHumanActionContext | IAutoMovieMotionHumanPartOf,
    props?: IAutoMovieMotionHumanRepeat.ILength,
  ): IAutoMovieMotionHumanOperationLength | IAutoMovieResult<number, IAutoMovieMotionError, null> {
    if (props === undefined)
      return { type: "operation", operation: first as IAutoMovieMotionHumanPartOf };
    const timing: ReturnType<typeof timeHumanStrokes> = timeHumanStrokes(
      first as IAutoMovieMotionHumanActionContext,
      props,
    );
    if (!timing.success) return timing;
    return { success: true, value: timing.value.seconds };
  }

  /**
   * Where a stroke starts, as a frame target an approach goal can take: a
   * between stroke's first goal's target, a slide's or a pivot's goal, a
   * trace's first point (`AutoMovieMotionHumanTrace.start`), a meeting's role
   * contact place.
   *
   * @param context The occurrence's context.
   * @param props The stroke.
   * @returns The first point's frame, or a refusal with no frame. Reports
   *   `parameter` (axis `stroke`) for a twist, an aim, a joint stroke or an
   *   orbit, which start wherever the hand or the joint is.
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRepeat.IStart,
  ): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
    return readHumanRepeatStart(context, props);
  }

  /**
   * Declare the cycle of bones that circle through shares of their clinical
   * ranges, as a neck or a shoulder rolls.
   *
   * @param props The bones and the signed share of each axis.
   * @returns The stroke to repeat.
   */
  export function jointOrbit(
    props: IJointOrbit,
  ): IAutoMovieMotionHumanRepeatOrbit {
    return { type: "orbit", ...props };
  }
}
