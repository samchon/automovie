import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/** The leading foot and both foot placements on the starting blocks. */
export interface IPlacedSprintStartBlocks {
  /**
   * The foot on the front plate, decided by which side of the lane the front
   * plate sits.
   */
  front: AutoMovieHumanSide;

  /**
   * Each foot's world placement: the ball at the middle of its plate's lower
   * edge and the sole on the face.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}
