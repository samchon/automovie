import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Coordinate readers bound to one copied horizontal frame.
 */
export interface IHumanFramePrepared {
  /**
   * Local left/up/forward metres to a fresh world point; an explicit
   * world-metre origin replaces only the copied default translation.
   */
  point(
    local: IAutoMovieVector3,
    origin?: IAutoMovieVector3,
  ): IAutoMovieVector3;

  /**
   * World point to fresh local left/up/forward metres in the copied default
   * frame.
   */
  local(world: IAutoMovieVector3): IAutoMovieVector3;

  /**
   * Local vector to its fresh world direction, without applying the origin.
   */
  direction(local: IAutoMovieVector3): IAutoMovieVector3;
}
