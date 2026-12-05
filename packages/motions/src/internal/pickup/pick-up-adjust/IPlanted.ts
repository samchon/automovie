import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * The frame each foot the entry bears on bears on; absent for one it does not.
 */
export interface IPlanted {
  leftFoot?: IAutoMovieMotionHumanContactWindow["support"] | undefined;
  rightFoot?: IAutoMovieMotionHumanContactWindow["support"] | undefined;
}
