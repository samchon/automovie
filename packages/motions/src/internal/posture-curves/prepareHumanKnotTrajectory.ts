import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotPiece } from "./IHumanKnotPiece";
import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../posture/internal/IHumanQuinticSegmentState";
import type { IPrepareHumanKnotTrajectoryTiming } from "./IPrepareHumanKnotTrajectoryTiming";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";
import { humanQuinticSegmentPrepare } from "../../posture/internal/humanQuinticSegmentPrepare";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { prepareHumanQuinticSegmentPosition } from "../../posture/internal/prepareHumanQuinticSegmentPosition";
import { prepareHumanQuinticSegmentState } from "../../posture/internal/prepareHumanQuinticSegmentState";
import { prepareReadHumanKnotTimingPosition } from "./prepareReadHumanKnotTimingPosition";
import { prepareReadHumanKnotTimingState } from "./prepareReadHumanKnotTimingState";
import { splitHumanKnots } from "./splitHumanKnots";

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
  const zero: number[] = knots[0]!.position.map((): number => 0);
  const start: number = timing.kind === "fixed" ? timing.times[0]! : 0;
  const { spans, end }: ITimeline = splitHumanKnots(knots).reduce(
    (line: ITimeline, piece: IHumanKnotPiece): ITimeline =>
      held(moved(line, knots, timing, piece), knots[piece.last]!, zero),
    held({ spans: [], end: start }, knots[0]!, zero),
  );
  const first = prepareRest(knots[0]!.position, zero);
  const last = prepareRest(knots[knots.length - 1]!.position, zero);
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    spans.length,
    (index: number): number => spans[index]!.start,
  );
  function find(t: number): ISpan {
    return spans[Math.max(0, after(t) - 1)]!;
  }
  const quintics = spans.length === 1 ? spans[0]!.quintics : undefined;
  return {
    start,
    end,
    ...(quintics === undefined ? {} : { quintics }),
    position: (t: number): number[] =>
      spans.length === 0 || t <= start
        ? first.position()
        : t >= end
          ? last.position()
          : find(t).position(t),
    state: (t: number): IHumanQuinticSegmentState =>
      spans.length === 0 || t <= start
        ? first.state()
        : t >= end
          ? last.state()
          : find(t).state(t),
  };
}

/*
 * The timeline with a knot's hold, where it has one.
 */
function held(
  line: ITimeline,
  knot: IHumanKnot,
  zero: readonly number[],
): ITimeline {
  return knot.dwell > 0
    ? {
        spans: [
          ...line.spans,
          { start: line.end, ...prepareRest(knot.position, zero) },
        ],
        end: line.end + knot.dwell,
      }
    : line;
}

/*
 * The timeline with a piece's movement.
 */
function moved(
  line: ITimeline,
  knots: readonly IHumanKnot[],
  timing: IPrepareHumanKnotTrajectoryTiming,
  piece: IHumanKnotPiece,
): ITimeline {
  const start: number = line.end;
  const positions: (readonly number[])[] = knots
    .slice(piece.first, piece.last + 1)
    .map((knot: IHumanKnot): readonly number[] => knot.position);
  if (timing.kind === "fixed") {
    // The piece leaves its first knot when that knot's hold ends and
    // reaches each later knot at its given second.
    const times: number[] = [
      start,
      ...timing.times.slice(piece.first + 1, piece.last + 1),
    ];
    return {
      spans: [...line.spans, prepareFixed(times, positions)],
      end: times[times.length - 1]!,
    };
  }
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions,
    segments: timing.segments.slice(piece.first, piece.last),
    knots: timing.knots?.slice(piece.first, piece.last + 1),
    precision: timing.precision,
    overshoot: timing.overshoot,
  });
  const position = prepareReadHumanKnotTimingPosition(timed);
  const state = prepareReadHumanKnotTimingState(timed);
  return {
    spans: [
      ...line.spans,
      {
        start,
        position: (t: number): number[] => position(t - start),
        state: (t: number): IHumanQuinticSegmentState => state(t - start),
      },
    ],
    end: start + timed.end,
  };
}

/*
 * A piece through knots at given seconds.
 */
function prepareFixed(
  times: readonly number[],
  positions: readonly (readonly number[])[],
): ISpan {
  const derived: readonly IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives(times, positions);
  const segments: IHumanQuinticSegmentSegment[] = times
    .slice(1)
    .map(
      (time: number, j: number): IHumanQuinticSegmentSegment =>
        humanQuinticSegmentPrepare(
          {
            position: positions[j]!,
            velocity: derived[j]!.velocity,
            acceleration: derived[j]!.acceleration,
          },
          {
            position: positions[j + 1]!,
            velocity: derived[j + 1]!.velocity,
            acceleration: derived[j + 1]!.acceleration,
          },
          time - times[j]!,
        ),
    );
  const find = AutoMovieEngineKeyframeSearch.prepareSegment(
    times.length,
    (index: number): number => times[index]!,
    "next",
  );
  const placed = segments.map((segment) =>
    prepareHumanQuinticSegmentPosition(segment),
  );
  const stated = segments.map((segment) =>
    prepareHumanQuinticSegmentState(segment),
  );
  return {
    start: times[0]!,
    quintics: segments,
    position: (t: number): number[] => {
      const j: number = find(t);
      return placed[j]!(t - times[j]!);
    },
    state: (t: number): IHumanQuinticSegmentState => {
      const j: number = find(t);
      return stated[j]!(t - times[j]!);
    },
  };
}

/*
 * Rest at a knot.
 */
function prepareRest(
  position: readonly number[],
  zero: readonly number[],
): {
  position: () => number[];
  state: () => IHumanQuinticSegmentState;
} {
  return {
    position: (): number[] => [...position],
    state: (): IHumanQuinticSegmentState => ({
      position: [...position],
      velocity: [...zero],
      acceleration: [...zero],
      jerk: [...zero],
    }),
  };
}

/*
 * The intervals of a curve so far, and the second the last one ends at.
 */
interface ITimeline {
  spans: readonly ISpan[];
  end: number;
}

/*
 * One interval of a prepared curve's timeline: a hold at a knot, a piece through
 * knots at given seconds, or a piece timed by TOPP-RA.
 */
interface ISpan {
  /* The exact segments of a fixed timing piece. */
  quintics?: readonly IHumanQuinticSegmentSegment[];

  /*
   * Its first second.
   */
  start: number;

  /*
   * Its position and state at a second of the curve.
   */
  position: (t: number) => number[];
  state: (t: number) => IHumanQuinticSegmentState;
}
