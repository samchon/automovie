import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * One capture step: the foot, its lift and landing seconds, and where it
 * leaves and lands.
 */
export interface ICaptureSwing {
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  departure: IAutoMovieMotionHumanFoot.IPlacement;
  arrival: IAutoMovieMotionHumanFoot.IPlacement;
}
