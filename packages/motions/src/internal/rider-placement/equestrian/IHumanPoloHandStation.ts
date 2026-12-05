import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One instant of a swing: where the wrist is, how the hand is turned and
 * where the tool's working point is.
 */
export interface IHumanPoloHandStation {
  /**
   * The wrist joint, metres.
   */
  wrist: IAutoMovieVector3;

  /**
   * The hand's rotation from its rest.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The working point, metres.
   */
  head: IAutoMovieVector3;
}
