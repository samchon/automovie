import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * Where both feet stand from a second on, until the next swing lands.
 */
export interface ICaptureStood {
  time: number;
  left: IAutoMovieMotionHumanFoot.IPlacement;
  right: IAutoMovieMotionHumanFoot.IPlacement;
}
