import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A fall's push away from the saddle.
 */
export interface IHumanUnseatDataPush {
  /**
   * Its direction in the carrier's frame, `+X` toward the falling side.
   */
  direction: IAutoMovieVector3;

  /**
   * Its speed, metres per second.
   */
  speed: number;
}
