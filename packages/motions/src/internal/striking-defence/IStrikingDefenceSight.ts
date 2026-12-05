import type { IAutoMovieVector3 } from "@automovie/interface";

/** The incoming stage line, its across direction and the side the performer shows. */
export interface IStrikingDefenceSight {
  /**
   * The unit world direction from the weapon to the struck region.
   */
  incoming: IAutoMovieVector3;

  /**
   * The unit horizontal world direction across the incoming line.
   */
  across: IAutoMovieVector3;

  /**
   * The sign along `across` that leads outside the weapon: +1 or -1.
   */
  outside: number;
}
