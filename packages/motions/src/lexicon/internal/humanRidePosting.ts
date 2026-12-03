import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A rising trot's posting: the seat lifts off the saddle along the mount's own
 * up by `post · sin²(π s)` over each stride's progress `s` and comes back once
 * a stride, the stride read from a stride time or between the instants of a cue
 * track (the mount's own strides); outside a cue track's strides, and without a
 * rising, the seat stays down.
 * Parameter rising: The stride time, the cue track's sorted strides, or none.
 * Parameter start: The ride's film start, seconds.
 * Parameter post: The posting's height, metres.
 * Returns: The seat's lift at a second of the ride.
 * When the stride time has no length, or the cue track
 * holds fewer than two instants.
 */
export function prepareHumanRidePosting(
  rising: humanRidePosting.Rising | undefined,
  start: number,
  post: number,
): humanRidePosting.IPosting {
  if (rising?.kind === "period")
    AutoMovieMotionHumanRefusal.Bound.above(
      "rising",
      rising.duration,
      0,
      "s",
    );
  if (rising?.kind === "strides" && rising.strides.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rising",
      value: rising.cue,
      feasible: null,
      reason: `the cue track ${rising.cue} holds ${rising.strides.length} instants, and a stride lies between two`,
      fix: "give a cue track with the mount's strides, or the stride time in seconds",
    });
  const windows: readonly IWindow[] =
    rising?.kind === "strides"
      ? rising.strides.slice(0, -1).map(
          (begin: number, i: number): IWindow => ({
            start: begin,
            end: rising.strides[i + 1]!,
            span: rising.strides[i + 1]! - begin,
          }),
        )
      : [];
  const holding: (t: number) => IWindow | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(windows);
  function stride(t: number): number | undefined {
    if (rising === undefined) return undefined;
    if (rising.kind === "period") return (t / rising.duration) % 1;
    const film: number = start + t;
    const window: IWindow | undefined = holding(film);
    return window === undefined ? undefined : (film - window.start) / window.span;
  }
  return {
    stride,
    lift: (t: number): number => {
      const through: number | undefined = stride(t);
      return through === undefined
        ? 0
        : post * Math.sin(Math.PI * through) ** 2;
    },
  };
}

/*
 * One stride's window of film seconds.
 */
interface IWindow {
  start: number;
  end: number;
  span: number;
}

/*
 * The rising trot's posting.
 */
export namespace humanRidePosting {
  /*
   * How the strides are given.
   */
  export type Rising = IRisingPeriod | IRisingStrides;

  /*
   * The posting's readers.
   */
  export interface IPosting {
    /*
     * How far through a stride a second of the ride is.
     * Parameter t: Ride seconds.
     * Returns: 0 to 1; none without a stride there.
     */
    stride(t: number): number | undefined;

    /*
     * The seat's lift off the saddle at a second.
     * Parameter t: Ride seconds.
     * Returns: Metres.
     */
    lift(t: number): number;
  }

  /** The `kind: "period"` variant of `Rising`. */
  export interface IRisingPeriod {
    /*
     * By a stride time.
     */
    kind: "period";

    /*
     * The stride time, seconds.
     */
    duration: number;
  }

  /** The `kind: "strides"` variant of `Rising`. */
  export interface IRisingStrides {
    /*
     * Between the instants of a cue track.
     */
    kind: "strides";

    /*
     * The cue track's name.
     */
    cue: string;

    /*
     * Its instants, film seconds, sorted.
     */
    strides: readonly number[];
  }
}
