import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";
import type { ILegShiftKey } from "./ILegShiftKey";

export interface ILegShiftTrajectory {
  start: number;
  end?: number;
  keys: readonly ILegShiftKey[];
  read: HumanReachTrajectoryRead;
}
