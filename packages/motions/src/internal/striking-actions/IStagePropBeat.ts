import type { IAutoMovieMotionHumanReachCourseStage } from "@automovie/interface";

/** A stage beat with a held prop, with +X out to the holding hand's side. */
export interface IStagePropBeat {
  /** The prop's mark that leads when the author names none. */
  mark: string;

  /** Seconds. */
  duration: number;

  /** The trunk's turn toward the holding hand's side, degrees. */
  turn: number;

  /** Whether the stance steps forward with the beat. */
  steps: boolean;

  /** The grip's path from the holding shoulder, arm lengths. */
  grip: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** The way from the grip to the mark along the path. */
  axis: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** The way the prop's upper side faces. */
  roll: IAutoMovieMotionHumanReachCourseStage.IVector;
}
