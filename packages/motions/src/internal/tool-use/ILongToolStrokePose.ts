import type { IAutoMovieVector3 } from "@automovie/interface";

/** The relative grip, heading and reach at one stroke phase. */
export interface ILongToolStrokePose {
  /**
   * The trailing grip, world metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The unit line from the trailing grip toward the face.
   */
  line: IAutoMovieVector3;

  /**
   * The unit way the face faces, square to the line.
   */
  facing: IAutoMovieVector3;

  /**
   * The lead hand along the line from the trailing grip, metres.
   */
  slide: number;

  /**
   * How far toward the work the stroke has come, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  reach: number;
}
