import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A foot's placement off the floor, on its way to or from a high seat.
 */
export interface IHumanMountFoot {
  /**
   * The ankle joint, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * A world point the knee bends toward.
   */
  bend: IAutoMovieVector3;

  /**
   * The foot's heading, degrees about +Y; it stays level.
   */
  yaw: number;
}
