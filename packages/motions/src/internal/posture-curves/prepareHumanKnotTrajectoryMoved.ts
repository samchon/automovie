import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotPiece } from "./IHumanKnotPiece";
import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import type { IPrepareHumanKnotTrajectoryTimeline as ITimeline } from "./IPrepareHumanKnotTrajectoryTimeline";
import type { IPrepareHumanKnotTrajectoryTiming } from "./IPrepareHumanKnotTrajectoryTiming";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { prepareHumanKnotTrajectoryFixed as prepareFixed } from "./prepareHumanKnotTrajectoryFixed";
import { prepareReadHumanKnotTimingPosition } from "./prepareReadHumanKnotTimingPosition";
import { prepareReadHumanKnotTimingState } from "./prepareReadHumanKnotTimingState";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/**
 * The timeline with a piece's movement.
 */
export function prepareHumanKnotTrajectoryMoved(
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
  const position: (t: number) => number[] = prepareReadHumanKnotTimingPosition(
    timed,
  );
  const state: (t: number) => IHumanQuinticSegmentState = prepareReadHumanKnotTimingState(
    timed,
  );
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
