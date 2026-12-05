import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A foot's plant on the bottom and where it settles from.
 */
export interface IResolvedFoot {
  /**
   * The crouch's ankle, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * The plant's ankle on the ground, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * The standing foot's rotation.
   */
  rotation: IAutoMovieQuaternion;
}
