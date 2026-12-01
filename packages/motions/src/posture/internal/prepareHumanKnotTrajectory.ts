import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { readHumanKnotTimingPosition } from "./readHumanKnotTimingPosition";
import { readHumanKnotTimingState } from "./readHumanKnotTimingState";
import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotPiece } from "./IHumanKnotPiece";
import { splitHumanKnots } from "./splitHumanKnots";
import type { IPrepareHumanKnotTrajectoryTiming } from "./IPrepareHumanKnotTrajectoryTiming";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "./humanQuinticSegmentPrepare";
import { humanQuinticSegmentPosition } from "./humanQuinticSegmentPosition";
import { humanQuinticSegmentState } from "./humanQuinticSegmentState";
import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "./humanMinimumJerkSplineDerivatives";

/*
 * Prepare a movement curve through knots and return its pure reader.
 *
 * The knots' holds (`splitHumanKnots`) split the curve into rest-to-rest
 * pieces, each joined by minimum-jerk quintics through its knots (Flash and
 * Hogan 1985, J. Neurosci. 5(7):1688; `HumanMinimumJerkSpline`,
 * `HumanQuinticSegment`). A fixed timing gives each knot's arrival second; an
 * optimal timing times each piece with TOPP-RA under its limits (Pham and Pham
 * 2018, IEEE T-RO 34(3):645; toppra, MIT; `parametrizeHumanKnots`). Each hold is an
 * explicit interval at its knot. Everything is solved here; a read only indexes
 * the prepared arrays by binary search and evaluates one closed-form
 * polynomial, so the reader answers any instant in any order.
 * Parameter knots: The knots, one or more, each with its dwell.
 * Parameter timing: How the pieces are timed.
 * Returns: The curve's reader.
 * When an optimal piece cannot be timed
 * (`parametrizeHumanKnots`).
 */
export function prepareHumanKnotTrajectory(
  knots: readonly IHumanKnot[],
  timing: IPrepareHumanKnotTrajectoryTiming,
): IPrepareHumanKnotTrajectoryTrajectory {
  const spans: ISpan[] = [];
  const pieces: IHumanKnotPiece[] = splitHumanKnots(knots);
  const zero: number[] = knots[0]!.position.map((): number => 0);
  let clock: number = timing.kind === "fixed" ? timing.times[0]! : 0;
  function hold(k: number): void {
    const knot: IHumanKnot = knots[k]!;
    if (knot.dwell > 0) {
      spans.push({
        kind: "hold",
        from: clock,
        position: knot.position,
      });
      clock += knot.dwell;
    }
  }
  hold(0);
  for (const piece of pieces) {
    const positions: (readonly number[])[] = knots
      .slice(piece.first, piece.last + 1)
      .map((knot: IHumanKnot): readonly number[] => knot.position);
    if (timing.kind === "fixed") {
      // The piece leaves its first knot when that knot's hold ends and
      // reaches each later knot at its given second.
      const times: number[] = [clock];
      for (let k: number = piece.first + 1; k <= piece.last; ++k)
        times.push(timing.times[k]!);
      const derived: IHumanMinimumJerkSplineDerivatives =
        humanMinimumJerkSplineDerivatives(times, positions);
      const segments: IHumanQuinticSegmentSegment[] = [];
      for (let j: number = 0; j + 1 < times.length; ++j)
        segments.push(
          humanQuinticSegmentPrepare(
            {
              position: positions[j]!,
              velocity: derived.velocities[j]!,
              acceleration: derived.accelerations[j]!,
            },
            {
              position: positions[j + 1]!,
              velocity: derived.velocities[j + 1]!,
              acceleration: derived.accelerations[j + 1]!,
            },
            times[j + 1]! - times[j]!,
          ),
        );
      spans.push({
        kind: "fixed",
        from: clock,
        times,
        segments,
      });
      clock = times[times.length - 1]!;
    } else {
      const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
        positions,
        segments: timing.segments.slice(piece.first, piece.last),
        knots: timing.knots?.slice(piece.first, piece.last + 1),
        precision: timing.precision,
        overshoot: timing.overshoot,
      });
      spans.push({
        kind: "optimal",
        from: clock,
        timed,
      });
      clock += timed.duration;
    }
    hold(piece.last);
  }
  const start: number = timing.kind === "fixed" ? timing.times[0]! : 0;
  const first: readonly number[] = knots[0]!.position;
  const last: readonly number[] = knots[knots.length - 1]!.position;
  function rest(position: readonly number[]): IHumanQuinticSegmentState {
    return {
      position: [...position],
      velocity: [...zero],
      acceleration: [...zero],
      jerk: [...zero],
    };
  }

  /*
   * The span holding an instant inside the curve, by binary search.
   */
  function find(seconds: number): ISpan {
    let low: number = 0;
    let high: number = spans.length - 1;
    while (low < high) {
      const middle: number = (low + high + 1) >> 1;
      if (spans[middle]!.from <= seconds) low = middle;
      else high = middle - 1;
    }
    return spans[low]!;
  }
  return {
    start,
    end: clock,
    position: (seconds: number): number[] => {
      if (spans.length === 0 || seconds <= start) return [...first];
      if (seconds >= clock) return [...last];
      const span: ISpan = find(seconds);
      switch (span.kind) {
        case "hold":
          return [...span.position];
        case "fixed": {
          const j: number = AutoMovieEngineKeyframeSearch.segment(
            span.times.length,
            (index: number): number => span.times[index]!,
            seconds,
            "next",
          );
          return humanQuinticSegmentPosition(
            span.segments[j]!,
            seconds - span.times[j]!,
          );
        }
        case "optimal":
          return readHumanKnotTimingPosition(span.timed, seconds - span.from);
      }
    },
    state: (seconds: number): IHumanQuinticSegmentState => {
      if (spans.length === 0 || seconds <= start) return rest(first);
      if (seconds >= clock) return rest(last);
      const span: ISpan = find(seconds);
      switch (span.kind) {
        case "hold":
          return rest(span.position);
        case "fixed": {
          const j: number = AutoMovieEngineKeyframeSearch.segment(
            span.times.length,
            (index: number): number => span.times[index]!,
            seconds,
            "next",
          );
          return humanQuinticSegmentState(
            span.segments[j]!,
            seconds - span.times[j]!,
          );
        }
        case "optimal":
          return readHumanKnotTimingState(span.timed, seconds - span.from);
      }
    },
  };
}

/*
 * One interval of a prepared curve's timeline.
 */
type ISpan = IHoldSpan | IFixedSpan | IOptimalSpan;

/*
 * A hold at a knot.
 */
interface IHoldSpan {
  /*
   * The kind.
   */
  kind: "hold";

  /*
   * Its first second.
   */
  from: number;

  /*
   * The knot held.
   */
  position: readonly number[];
}

/*
 * A piece through knots at given seconds.
 */
interface IFixedSpan {
  /*
   * The kind.
   */
  kind: "fixed";

  /*
   * Its first second.
   */
  from: number;

  /*
   * Each of its knots' seconds.
   */
  times: readonly number[];

  /*
   * The quintic between each two of its knots, in seconds.
   */
  segments: readonly IHumanQuinticSegmentSegment[];
}

/*
 * A piece timed by TOPP-RA.
 */
interface IOptimalSpan {
  /*
   * The kind.
   */
  kind: "optimal";

  /*
   * Its first second.
   */
  from: number;

  /*
   * Its path and time map, from zero at `from`.
   */
  timed: IHumanKnotTimingTimed;
}
