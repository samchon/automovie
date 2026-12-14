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
  keep: IAutoMovieMotionHumanReach.IKeep;
  on?: AutoMovieHumanoidBone;
  rise?: (ratio: number) => number;
  side: AutoMovieHumanSide;
  span: IAutoMovieMotionHumanArmPlanned.ISpan;
}
