import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "../IHumanReachTrajectoryHold";
import { observeHumanReach } from "../observeHumanReach";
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
  const axis: IAutoMovieVector3 | undefined = from.approaching ??
    to.withdrawing;
  const approaching: boolean = from.approaching !== undefined;
  // The same progress controls normal distance and available inclination.
  // Exact endpoints use their own readers, including the held palm plane.
  const interpolate: typeof blend = axis === undefined
    ? blend
    : (
      a: IAutoMovieHumanLimbGoal,
      b: IAutoMovieHumanLimbGoal,
      weight: number,
    ): IAutoMovieHumanLimbGoal => ({
        ...blend(a, b, weight),
        freedom: {
          type: "cone",
          axis,
          from: 0,
          to: 90 * (approaching ? 1 - weight : weight),
        },
      });
  function read(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal {
    const weight: number = progress((t - start) / span);
    if (weight <= 0) return from.read(posture, t);
    if (weight >= 1) return to.read(posture, t);
    return interpolate(from.read(posture, t), to.read(posture, t), weight);
  }
  type Reading = ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>>;
  function observe(posture: IAutoMovieMotionHumanPosture, t: number): Reading {
    const weight: number = progress((t - start) / span);
    if (weight >= 1) return observeHumanReach(to.read, posture, t);
    const before: Reading = observeHumanReach(from.read, posture, t);
    if (weight <= 0 || !before.success) return before;
    const after: Reading = observeHumanReach(to.read, posture, t);
    return withContactWarnings(
      after.success
        ? { ...after, value: interpolate(before.value, after.value, weight) }
        : after,
      before,
    );
  }
  return Object.assign(read, { observe });
}
