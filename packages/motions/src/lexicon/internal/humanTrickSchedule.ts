import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanTrick,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A trick ride's schedule: each figure's transfer then its hold, one after
 * another, the ride ending back in the seat; at a second the current figure and
 * the minimum-jerk share of its transfer, and a `kind:index` cue where each
 * transfer ends.
 * Parameter figures: The figures in order.
 * Returns: The schedule.
 * When there is no figure, the last is not a seat, a
 * transfer has no length, a hold is negative, or a pickup names no prop.
 */
export function prepareHumanTrickSchedule(
  figures: readonly IAutoMovieMotionHumanTrick.IFigure[],
): humanTrickSchedule.ISchedule {
  if (figures.length === 0 || figures[figures.length - 1]!.kind !== "seat")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "figures",
      value: figures.map(
        (f: IAutoMovieMotionHumanTrick.IFigure): string => f.kind,
      ),
      feasible: null,
      reason:
        "trick riding holds at least one figure and ends back in the seat",
      fix: "end on a seat figure",
    });
  figures.forEach(
    (figure: IAutoMovieMotionHumanTrick.IFigure, i: number): void => {
      AutoMovieMotionHumanRefusal.Bound.above(`figures.${i}.transfer`, figure.transfer, 0, "s");
      AutoMovieMotionHumanRefusal.Bound.least(`figures.${i}.seconds`, figure.hold, 0, "s");
      if (figure.kind === "pickup" && figure.object === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `figures.${i}.object`,
          value: undefined,
          feasible: null,
          reason: "a pickup takes a prop from the ground, and none is named",
          fix: "name the prop the pickup takes",
        });
    },
  );
  const starts: number[] = [];
  let clock: number = 0;
  for (const figure of figures) {
    starts.push(clock);
    clock += figure.transfer + figure.hold;
  }
  const duration: number = clock;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      figures.length,
      (i: number): number => starts[i]!,
    );
  return {
    starts,
    duration,
    events: figures.map(
      (
        figure: IAutoMovieMotionHumanTrick.IFigure,
        i: number,
      ): IAutoMovieMotionEvent => ({
        name: `${figure.kind}:${i}`,
        ratio: (starts[i]! + figure.transfer) / duration,
      }),
    ),
    at: (t: number): humanTrickSchedule.IAt => {
      // The last figure that has begun, the first before any has.
      const index: number = Math.max(0, firstAfter(t) - 1);
      return {
        index,
        ratio: share(
          Math.min(1, (t - starts[index]!) / figures[index]!.transfer),
        ),
      };
    },
  };
}

/*
 * The trick ride's schedule.
 */
export namespace humanTrickSchedule {
  /*
   * A second's figure and its transfer's share.
   */
  export interface IAt {
    /*
     * The current figure's index.
     */
    index: number;

    /*
     * The minimum-jerk share of its transfer, 0 to 1.
     */
    ratio: number;
  }

  /*
   * The figures' starts, the ride's length, its cues and its reader.
   */
  export interface ISchedule {
    /*
     * Each figure's start, seconds.
     */
    starts: number[];

    /*
     * The ride's seconds.
     */
    duration: number;

    /*
     * Each figure's cue where its transfer ends.
     */
    events: IAutoMovieMotionEvent[];

    /*
     * The figure and share at a second.
     * Parameter t: Seconds into the ride.
     * Returns: The figure and its transfer's share.
     */
    at(t: number): IAt;
  }
}
