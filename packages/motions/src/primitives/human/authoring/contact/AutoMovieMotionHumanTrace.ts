import type {
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPartTraceSwipe,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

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
  ): IAutoMovieMotionHumanPartTraceSwipe<Instant> {
    return { type: "traceSwipe", props };
  }

  /** Apply the authored amplitude range to the path axis without sharing mutable data. */
  export function amplitude(
    range: Omit<IAutoMovieMotionHumanVariation.IRange, "axis">,
  ): IAutoMovieMotionHumanVariation.IRange {
    return { ...structuredClone(range), axis: "path" };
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
  ): IAutoMovieMotionHumanPartTraceAlong<Instant> {
    return along(props);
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
   * @todo Waits for a path that a surface of the body follows and for a contact
   *   that leaves a turn free. The compiler refuses both here, and it follows a held
   *   point with a fixed turn alone. A palm that wipes goes through a `trace` stage
   *   of `AutoMovieMotionHumanReach.arm` until then.
   */
  export function along<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTraceAlong<Instant> {
    return { type: "traceAlong", props };
  }

  /**
   * Declare a phase as long as a trace takes at its pace.
   *
   * @param operation The trace, with its `speed`; compose the same object.
   * @returns The phase's length, never shorter than the hand can follow the path.
   */
  export function length(
    operation: IAutoMovieMotionHumanPartTraceAlong,
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation };
  }
}
