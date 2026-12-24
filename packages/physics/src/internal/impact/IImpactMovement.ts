import type { IAutoMovieVector3 } from "@automovie/interface";

/** One unknown speed of a body: how its links move at one unit of it. */
export interface IImpactMovement {
  /** Number of the first link that it moves. */
  readonly link: number;

  /** Number of the last link that it moves. */
  readonly last: number;

  /** Its number among the freedoms of the body, or -1 for a movement of the root. */
  readonly freedom: number;

  /** Turning, radians. */
  readonly turn: IAutoMovieVector3;

  /** Way of that point of the moving links that lies at the common point of moments. */
  readonly way: IAutoMovieVector3;
}
