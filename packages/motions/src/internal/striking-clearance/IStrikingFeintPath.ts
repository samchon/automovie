import type { IAutoMovieVector3 } from "@automovie/interface";

/** The authored wrist path and maximum progress for the staged gesture. */
export interface IStrikingFeintPath {
  /**
   * The share of the way the feint declares, in (0, 1).
   */
  declared: number;

  /**
   * The point aimed at, world metres.
   */
  aimed: IAutoMovieVector3;

  /**
   * The wrist at the launch, world metres.
   */
  origin: IAutoMovieVector3;

  /**
   * The committed punch's wrist at its contact, world metres.
   */
  end: IAutoMovieVector3;

  /**
   * The fist's reach past the wrist, metres.
   */
  reach: number;

  /**
   * The horizontal unit line toward the target.
   */
  line: IAutoMovieVector3;

  /**
   * Film second of the launch.
   */
  launch: number;
}
