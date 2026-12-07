import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "../IHumanReachTrajectoryHold";
import { prepareHumanReachTrajectoryBlend } from "../prepareHumanReachTrajectoryBlend";

/**
 * The move between two holds: the blend of their reads by the later one's
 * progress.
 */
export function prepareMove(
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
