import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { IPiece as IHumanPropDynamicsPiece } from "./IPiece";

/**
 * The stretches' trajectories as one, each piece's knots within its span.
 */
export function joined(
  start: number,
  end: number,
  pieces: readonly IHumanPropDynamicsPiece[],
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  const last: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    pieces[pieces.length - 1]!.path;
  const times: number[] = pieces.flatMap((p: IHumanPropDynamicsPiece, i: number): number[] =>
    p.path.times.filter(
      (t: number): boolean => t <= p.end && (i === 0 || t > pieces[i - 1]!.end),
    ),
  );
  return {
    start: start,
    end: end,
    h: pieces[0]!.path.h,
    knots: times.length,
    times,
    at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState =>
      (pieces.find((p: IHumanPropDynamicsPiece): boolean => t < p.end)?.path ?? last).at(t),
  };
}
