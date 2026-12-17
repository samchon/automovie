import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "./IHumanReachTrajectoryHold";
import { observeHumanReach } from "./observeHumanReach";
import type { IPiece } from "./prepare-human-reach-trajectory/IPiece";
import { prepareMove } from "./prepare-human-reach-trajectory/prepareMove";
import { prepareHumanReachTrajectoryBlend } from "./prepareHumanReachTrajectoryBlend";

/**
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
  const { share }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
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
  const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    pieces.length,
    (index: number): number => pieces[index]!.end,
  );
  function piece(t: number): HumanReachTrajectoryRead {
    const place: number = after(t);
    return place < pieces.length ? pieces[place]!.read : last;
  }
  function read(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal {
    return piece(t)(posture, t);
  }
  function observe(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> {
    return observeHumanReach(piece(t), posture, t);
  }
  if (
    !holds.some((hold: IHumanReachTrajectoryHold): boolean => hold.read.material !== undefined)
  )
    return Object.assign(read, { observe });
  // A release key belongs to its outgoing hold, even when the piece
  // reader already selects the following blend at weight zero.
  const next: (time: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    holds.length,
    (index: number): number => holds[index]!.start,
  );
  function material(
    time: number,
  ): ReturnType<NonNullable<HumanReachTrajectoryRead["material"]>> {
    const held: IHumanReachTrajectoryHold | undefined = holds[next(time) - 1];
    return held !== undefined && time <= held.end
      ? held.read.material?.(time)
      : undefined;
  }
  return Object.assign(read, { observe, material });
}
