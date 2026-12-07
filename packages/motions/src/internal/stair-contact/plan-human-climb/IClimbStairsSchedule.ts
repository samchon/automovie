import type { IAutoMovieMotionClockInstant } from "@automovie/interface";

import { type IClimbStairsPrintsMove } from "../IClimbStairsPrintsMove";

/**
 * A climb's steps over their swings and the instants they name.
 */
export interface IClimbStairsSchedule {
  moves: readonly IClimbStairsPrintsMove[];
  instants: readonly IAutoMovieMotionClockInstant[];
}
