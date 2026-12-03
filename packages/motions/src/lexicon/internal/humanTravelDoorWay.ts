import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The way through a door.
 */
export namespace humanTravelDoorWay {
  /*
   * The way through an opening.
   */
  export interface IWay {
    /*
     * The obstacle passed through.
     */
    obstacle: IAutoMovieMotionHumanObstacle;

    /*
     * Its opening.
     */
    opening: IAutoMovieMotionObstacleAperture;

    /*
     * The level way through, unit, away from the walker.
     */
    out: IAutoMovieVector3;

    /*
     * A floor point on the way, from the opening's middle.
     * Parameter metres: Distance along the way; negative before the sill.
     * Returns: The floor point, world metres.
     */
    along(metres: number): IAutoMovieVector3;
  }
}
