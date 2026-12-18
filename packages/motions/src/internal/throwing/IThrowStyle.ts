import type { IAutoMovieVector3 } from "@automovie/interface";

/** How one style of one-handed throw leaves the hand. */
export interface IThrowStyle {
  /**
   * The wrist at the release from the entered shoulder, arm lengths, with +X out
   * to the throwing side.
   */
  wrist: IAutoMovieVector3;

  /** The release angle above the horizontal, degrees. */
  elevation: number;

  /** The largest miss of that angle, degrees. */
  bound: number;

  /** Seconds from entry to release for an elite thrower. */
  deliver: number;
}
