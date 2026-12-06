import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

/** The played schedule entry and the motion and start it was bound to. */
export interface IHumanActionEventPlacement {
  entry: IAutoMovieScheduleEntry;
  motion: IAutoMovieMotionHumanPrepared;
  start: number;
}
