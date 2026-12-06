import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IStrikingStrainArm {
  /**
   * The grip's offset in the hand's frame, metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The fingers' direction in the hand's frame.
   */
  fingers: IAutoMovieVector3;

  /**
   * The forearm, metres.
   */
  forearm: number;

  /**
   * The upper arm, metres.
   */
  upperArm: number;
}
