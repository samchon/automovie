import type { IAutoMovieVector3 } from "@automovie/interface";

/** The common mass of a body that moves as one. */
export interface IMassCentre {
  /** Kilograms. */
  readonly mass: number;

  /** Its place, metres. */
  readonly centre: IAutoMovieVector3;

  /** Its speed, metres per second. */
  readonly linear: IAutoMovieVector3;

  /** Turning speed of the root, radians per second. */
  readonly angular: IAutoMovieVector3;
}
