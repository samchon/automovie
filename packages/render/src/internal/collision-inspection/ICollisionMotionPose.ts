import type {
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A part's features and world box at one instant.
 */
export interface ICollisionMotionPose {
  /**
   * Feature points in world metres.
   */
  readonly points: readonly IAutoMovieVector3[];
  /**
   * World bounds at the instant. Those of a shape are rounded outward.
   */
  readonly box: IAutoMovieSubjectBox;
}
