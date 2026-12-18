import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";

export interface IKeptReach {
  end: number;
  goal: HumanReachTrajectoryRead;
  /** The complete goal is independent of time at a fixed posture. */
  fixedGoal?: true;
  /**
   * The seconds one goal rests on its site. The displayed hand keeps to a
   * partner's site between the waypoints of this interval too.
   */
  held?: { readonly start: number; readonly end: number };
  keep: IAutoMovieMotionHumanReach.IKeep;
  on?: AutoMovieHumanoidBone;
  rise?: (ratio: number) => number;
  side: AutoMovieHumanSide;
  span: IAutoMovieMotionHumanArmPlanned.ISpan;
}
