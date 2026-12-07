import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotPiece } from "./IHumanKnotPiece";
import type { IPrepareHumanKnotTrajectorySpan as ISpan } from "./IPrepareHumanKnotTrajectorySpan";
import type { IPrepareHumanKnotTrajectoryTimeline as ITimeline } from "./IPrepareHumanKnotTrajectoryTimeline";
import type { IPrepareHumanKnotTrajectoryTiming } from "./IPrepareHumanKnotTrajectoryTiming";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanKnotTrajectoryHeld as held } from "./prepareHumanKnotTrajectoryHeld";
import { prepareHumanKnotTrajectoryMoved as moved } from "./prepareHumanKnotTrajectoryMoved";
import { prepareHumanKnotTrajectoryRest as prepareRest } from "./prepareHumanKnotTrajectoryRest";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { splitHumanKnots } from "./splitHumanKnots";

/**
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
  const first: ReturnType<typeof prepareRest> = prepareRest(
    knots[0]!.position,
    zero,
  );
  const last: ReturnType<typeof prepareRest> = prepareRest(
    knots[knots.length - 1]!.position,
    zero,
  );
  const after: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    spans.length,
    (index: number): number => spans[index]!.start,
  );
  function find(t: number): ISpan {
    return spans[Math.max(0, after(t) - 1)]!;
  }
  const quintics: ISpan["quintics"] = spans.length === 1
    ? spans[0]!.quintics
    : undefined;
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
