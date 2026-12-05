import type {
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanLimbVanishedRefusal } from "../limb-chain-placement/HumanLimbVanishedRefusal";
import type { ITrajectoryHumanElbowPathStretch } from "./ITrajectoryHumanElbowPathStretch";
import type { ITrajectoryHumanElbowPathTrajectory } from "./ITrajectoryHumanElbowPathTrajectory";
import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";
import { prepareTrajectoryHumanElbowPathStretch } from "./prepareTrajectoryHumanElbowPathStretch";
import { trajectoryHumanElbowPath } from "./trajectoryHumanElbowPath";

/*
 * The stretch, the arm's side and its seed of `trajectoryHumanElbowPath`.
 */

/**
 * A continued trajectory's knots, each fitted continuing the one before.
 *
 * Where an arm's admitted arc vanishes while another elbow path takes the
 * hand's turn (`HumanLimbVanishedRefusal`), the arm's change of path over the
 * stretch about the knot (`stretch`) is planned by the trajectory planner
 * (`trajectoryHumanElbowPath`) from the arm and seed the stretch starts with,
 * and the stretch's knots are laid on the planned arm. The one handling every
 * continued trajectory of an arm shares (`trajectoryLimbSwivels`,
 * `AutoMovieMotionHumanArmChain`, the performance's anchor trajectory).
 *
 * @param trajectory The trajectory's instants, fits and readings.
 * @returns The knots, one per instant.
 * @throws When no trajectory meets the planner's constraints, or a fit
 *   refuses for another cause.
 */
export function trajectoryHumanElbowPathLaid<Knot>(trajectory: ITrajectoryHumanElbowPathTrajectory<Knot>): Knot[] {
  const { body, times, instants } = trajectory;
  // Whether each knot is an instant of the plan's.
  const stops: readonly boolean[] = times.map((t: number): boolean =>
    instants.includes(t),
  );
  const out: Knot[] = [];
  for (let i: number = 0; i < times.length; ++i) {
    try {
      out.push(i === 0 ? trajectory.first() : trajectory.next(i, out[i - 1]!));
    } catch (error: unknown) {
      if (i === 0 || !(error instanceof HumanLimbVanishedRefusal)) throw error;
      const limb: TrajectoryHumanElbowPathLimb = error.value as TrajectoryHumanElbowPathLimb;
      const { from, to }: ITrajectoryHumanElbowPathStretch = prepareTrajectoryHumanElbowPathStretch(
        stops,
        (k: number): boolean => {
          const { limbs }: IAutoMovieMotionHumanPosture = trajectory.posture(
            times[k]!,
          );
          return (
            (limb === "leftArm" ? limbs.leftArm : limbs.rightArm) !== undefined
          );
        },
      )(i);
      const hold: IAutoMovieSwivelSeed | undefined = trajectory.seed(
        out[from]!,
        limb,
      );
      const played: IAutoMovieMotionHumanArmTrajectory.Played =
        trajectoryHumanElbowPath({
          body,
          limb,
          times: times.slice(from, to + 1),
          instants: times
            .slice(from, to + 1)
            .filter((_: number, k: number): boolean => stops[from + k]!),
          posture: (t: number): IAutoMovieMotionHumanPosture =>
            trajectory.posture(t),
          rest: trajectory.arm(out[from]!, from, limb),
          ...(hold === undefined ? {} : { hold }),
        });
      out.length = from + 1;
      for (let k: number = from + 1; k <= to; ++k)
        out.push(trajectory.planned(k, out[k - 1]!, limb, played(times[k]!)));
      i = to;
    }
  }
  return out;
}
