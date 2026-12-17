import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A wall's fixed face: its foot on the floor, its outward normal and its run,
 * both horizontal, and the hold frame of a world point on it.
 */
export interface IWallRunHumanWallRunWall {
  /**
   * The wall's origin on the floor, world metres.
   */
  center: IAutoMovieVector3;

  /**
   * The floor's height the performer stands on, world metres.
   */
  floor: number;

  /**
   * The face's outward normal, horizontal.
   */
  normal: IAutoMovieVector3;

  /**
   * The face's run, horizontal.
   */
  axis: IAutoMovieVector3;

  /**
   * A hold at a world point whose outward normal is the given direction,
   * offset from the face's affordance.
   */
  at(
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieMotionHumanBase.IHoldTarget;
}
