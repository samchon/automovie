import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPartTraceSwipe,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareTraceAlong } from "../../../../internal/motion-compiler/path/prepareTraceAlong";
import { prepareTraceStart } from "../../../../internal/motion-compiler/path/prepareTraceStart";
import { prepareTraceSwipe } from "../../../../internal/motion-compiler/path/prepareTraceSwipe";
import { prepareTraceTool } from "../../../../internal/motion-compiler/path/prepareTraceTool";
import { timeHumanTrace } from "../../../../internal/motion-compiler/timing/timeHumanTrace";
import { HUMAN_TRACE_AMPLITUDE } from "../../../../internal/trace-timing/HUMAN_TRACE_AMPLITUDE";

/**
 * Declares a hand surface or a held tool's point moved along a path: writing,
 * wiping, a bow on a string, a baton, a swipe on a screen.
 *
 * When the hand must first reach the path and leave it afterwards, state the
 * path as a `trace` stage of `AutoMovieMotionHumanReach.arm`. Repeat a stroke
 * with `AutoMovieMotionHumanRepeat`.
 */
export namespace AutoMovieMotionHumanTrace {
  /** A straight index-pad swipe over a named screen. */
  export interface ISwipe<
    Instant extends string,
  > extends IAutoMovieMotionHumanTrace.ISwipe<Instant> {}

  /**
   * Slide the index pad along the centreline of a fixed screen.
   *
   * @param props The contact's instants, the hand, the screen, and where the
   *   pad starts and ends as shares of the screen's width from its centre.
   * @returns The swipe, with one contact on the glass over its instants.
   */
  export function swipe<Instant extends string>(
    props: Omit<ISwipe<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTraceSwipe<Instant>;

  /**
   * Prepare the swipe now in an action's context.
   *
   * @param context The occurrence and its props and entry supports.
   * @param props The clock, contact instants, hand, screen and width shares.
   * @returns The prepared arm, finger and contact tracks, or a refusal with no part.
   */
  export function swipe<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: ISwipe<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function swipe<Instant extends string>(
    first: IAutoMovieMotionHumanActionContext | Omit<ISwipe<Instant>, "phases">,
    props?: ISwipe<Instant>,
  ):
    | IAutoMovieMotionHumanPartTraceSwipe<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return { type: "traceSwipe", props: first as Omit<ISwipe<Instant>, "phases"> };
    return prepareTraceSwipe<Instant>(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * How much a traced path's size differs from pass to pass and from person to
   * person: nominal 1 at every skill, with a coefficient of variation of 10 %
   * for a novice and 5 % for an elite on the `path` axis.
   *
   * @returns A fresh copy of the range.
   */
  export function amplitude(): IAutoMovieMotionHumanVariation.IRange {
    return structuredClone(HUMAN_TRACE_AMPLITUDE);
  }

  /**
   * Draw a held tool's point along a path.
   *
   * @param props The held point, the path, its live frame, the pace in metres
   *   per second and the instants.
   * @returns The trace.
   */
  export function tool<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases" | "effector"> & {
      effector: IAutoMovieMotionHumanEffectorHeld;
    },
  ): IAutoMovieMotionHumanPartTraceAlong<Instant>;

  /**
   * Prepare a held tool's point along a polyline at a pace now, in an action's
   * context.
   *
   * @param context The occurrence and its displayed entry grip.
   * @param props The phases, start, rigid held effector, polyline, frame, speed
   *   and optional elbow rule.
   * @returns The arm track spanning the stroke, or a refusal with no part.
   */
  export function tool<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<
      IAutoMovieMotionHumanTrace.IAlong<Instant>,
      "phases" | "start" | "frame" | "elbow"
    > & {
      effector: IAutoMovieMotionHumanEffectorHeld;
      path: IAutoMovieMotionHumanTracePolyline;
      speed: number;
    },
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function tool<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | (Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases" | "effector"> & {
          effector: IAutoMovieMotionHumanEffectorHeld;
        }),
    props?: Pick<
      IAutoMovieMotionHumanTrace.IAlong<Instant>,
      "phases" | "start" | "frame" | "elbow"
    > & {
      effector: IAutoMovieMotionHumanEffectorHeld;
      path: IAutoMovieMotionHumanTracePolyline;
      speed: number;
    },
  ):
    | IAutoMovieMotionHumanPartTraceAlong<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return along(first as Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">);
    return prepareTraceTool<Instant>(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Move a hand surface or a held prop's point along a path.
   *
   * Write a pen-up segment as points off the surface, with a positive Y in the
   * frame.
   *
   * @param props The effector, the path, the frame it is laid out in, the
   *   contact held with the surface, the pace or the points' times, the elbow
   *   and the instants.
   * @returns The trace, with a contact over each stretch on the surface.
   */
  export function along<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTraceAlong<Instant>;

  /**
   * Prepare an effector along a path over a window now, in an action's
   * context.
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the path, its frame, the contact
   *   and the window.
   * @returns The prepared part, or a refusal with no part.
   */
  export function along<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function along<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">,
    props?: IAutoMovieMotionHumanTrace.IAlong<Instant>,
  ):
    | IAutoMovieMotionHumanPartTraceAlong<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "traceAlong",
        props: first as Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">,
      };
    return prepareTraceAlong<Instant>(first as IAutoMovieMotionHumanActionContext, props);
  }

  /**
   * Where a path starts, as a frame target: the target an approach goal takes
   * before a `trace` stage.
   *
   * The target is the first point in the path's frame, turned as the frame
   * is. A circle starting `near` starts at the point of its rim nearest the
   * performer as the action is entered.
   *
   * @param context The occurrence's context.
   * @param props The path and its frame.
   * @returns The first point's frame target, or the path or radius refusal
   *   {@link along} reports, with no target.
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IStart,
  ): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
    return prepareTraceStart(context, props);
  }

  /**
   * Declare a phase as long as a trace takes at its pace.
   *
   * @param operation The trace, with its `speed`; compose the same object.
   * @returns The phase's length, never shorter than the hand can follow the path.
   */
  export function length(
    operation: IAutoMovieMotionHumanPartTraceAlong,
  ): IAutoMovieMotionHumanOperationLength;

  /**
   * How many seconds a path takes at a pace, read now in an action's context:
   * the compiler's trace timing, never less than the path's time-optimal
   * timing at the hand's rate limits.
   *
   * @param context The occurrence's context.
   * @param props The path, its frame and the pace.
   * @returns The duration in seconds, or a refusal with no duration. Reports
   *   `parameter` (axis `speed`) for a pace that is not positive.
   */
  export function length(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.ILength,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null>;

  export function length(
    first: IAutoMovieMotionHumanActionContext | IAutoMovieMotionHumanPartTraceAlong,
    props?: IAutoMovieMotionHumanTrace.ILength,
  ): IAutoMovieMotionHumanOperationLength | IAutoMovieResult<number, IAutoMovieMotionError, null> {
    if (props === undefined)
      return { type: "operation", operation: first as IAutoMovieMotionHumanPartTraceAlong };
    const timing: ReturnType<typeof timeHumanTrace> = timeHumanTrace(
      first as IAutoMovieMotionHumanActionContext,
      "",
      props,
    );
    if (!timing.success) return timing;
    return { success: true, value: timing.value.seconds };
  }
}
