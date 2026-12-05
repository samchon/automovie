import type { IAutoMovieVector3 } from "@automovie/interface";

/** One sampled point and its radius for the stage clearance query. */
export interface IStrikingClearanceSample {
  /**
   * The point, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The limb's radius there, metres.
   */
  radius: number;
}
