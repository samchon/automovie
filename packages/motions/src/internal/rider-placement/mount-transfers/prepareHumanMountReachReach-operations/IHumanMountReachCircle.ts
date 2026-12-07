import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A shoulder's circle under the spine's flexion, `a + b cos θ + c sin θ`,
 * world metres, and the arm's reach, metres.
 */
export interface IHumanMountReachCircle {
  /**
   * The circle's centre.
   */
  a: IAutoMovieVector3;

  /**
   * Its cosine radius.
   */
  b: IAutoMovieVector3;

  /**
   * Its sine radius.
   */
  c: IAutoMovieVector3;

  /**
   * The side of the arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The ratio `ARM` of the arm's length, shoulder to wrist.
   */
  reach: number;
}
