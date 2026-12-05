import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWalkPrint } from "./IHumanWalkPrint";

/** A footprint with lift and landing times in seconds. */
export interface IHumanWalkStep extends IHumanWalkPrint {
  /**
   * The second the foot leaves.
   */
  lifts: number;

  /**
   * The second it lands.
   */
  lands: number;

  /**
   * The path's point midway between the two feet as it lands, on the ground.
   */
  middle: IAutoMovieVector3;

  /**
   * The body's heading there, degrees about +Y.
   */
  heading: number;
}
