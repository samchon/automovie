import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The outgoing flight's next ground plant on the new local clock. */
export interface IWalkStrideFlight {
  /**
   * The first side to land.
   */
  side: AutoMovieHumanSide;

  /**
   * Seconds from the cut to that landing.
   */
  remaining: number;

  /**
   * The predecessor's next footfall frame and its contact offset.
   */
  landing?: IAutoMovieMotionHumanWalkFoot.IFoot & {
    contact?: IAutoMovieVector3;
  };
}
