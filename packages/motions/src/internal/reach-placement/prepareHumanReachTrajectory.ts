import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../../compose/internal/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "./IHumanReachTrajectoryHold";
import { prepareHumanReachTrajectoryBlend } from "./prepareHumanReachTrajectoryBlend";

/*
 * The trajectory of holds as one goal over the action: each hold's read inside
 * it, the blend of two neighbours' reads between them by the later hold's
 * progress (minimum-jerk where it states none), the first read before the
 * first and the last read after the last.
 * Parameter holds: The holds, in clock order, none overlapping.
 * Returns: The goal at a second.
 */
export function prepareHumanReachTrajectory(
  holds: readonly IHumanReachTrajectoryHold[],
): HumanReachTrajectoryRead {
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  const pieces: readonly IPiece[] = holds.flatMap(
    (hold: IHumanReachTrajectoryHold, i: number): IPiece[] => [
      ...(i === 0 || holds[i - 1]!.end === hold.start
        ? []
        : [{ end: hold.start, read: prepareMove(holds[i - 1]!, hold, share, blend) }]),
      { end: hold.end, read: hold.read },
    ],
  );
  const last: HumanReachTrajectoryRead = holds[holds.length - 1]!.read;
  // The first piece that ends after the second, by the one search of a curve's
  // segment.
  const after: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    pieces.length,
    (index: number): number => pieces[index]!.end,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    const place: number = after(t);
    return place < pieces.length
      ? pieces[place]!.read(posture, t)
      : last(posture, t);
  };
}

/*
 * The move between two holds: the blend of their reads by the later one's
 * progress.
 */
function prepareMove(
  from: IHumanReachTrajectoryHold,
  to: IHumanReachTrajectoryHold,
  share: (u: number) => number,
  blend: ReturnType<typeof prepareHumanReachTrajectoryBlend>,
): HumanReachTrajectoryRead {
  const start: number = from.end;
  const span: number = to.start - start;
  const progress: (u: number) => number = to.progress ?? share;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    const weight: number = progress((t - start) / span);
    if (weight <= 0) return from.read(posture, t);
    if (weight >= 1) return to.read(posture, t);
    return blend(from.read(posture, t), to.read(posture, t), weight);
  };
}

/*
 * A piece of the trajectory, a hold or the move into one: its end and its
 * read.
 */
interface IPiece {
  end: number;
  read: HumanReachTrajectoryRead;
}
