import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEffector,
} from "@automovie/interface";

import type { IHumanReachTrajectoryHold } from "../reach-placement/IHumanReachTrajectoryHold";
import type { ITraced } from "./ITraced";

/**
 * What a stage leaves to the next: when it ends, the effector it moved, and the
 * holds, events, contacts and traces so far.
 */
export interface IStageLeft {
  previous: number;
  effector: IAutoMovieMotionHumanEffector | undefined;
  holds: readonly IHumanReachTrajectoryHold[];
  events: readonly IAutoMovieMotionEvent[];
  contacts: readonly IAutoMovieMotionHumanContactWindow[];
  traces: readonly ITraced[];
  rests: readonly number[];
}
