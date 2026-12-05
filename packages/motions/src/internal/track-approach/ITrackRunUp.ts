import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/** The displayed approach, its planted take-off foot and the remaining stance in seconds. */
export interface ITrackRunUp {
  /**
   * The planted take-off foot.
   */
  foot: AutoMovieHumanSide;

  /**
   * The body's horizontal speed at the entry, m/s.
   */
  speed: number;

  /**
   * The horizontal direction of travel, a unit world vector.
   */
  heading: IAutoMovieVector3;

  /**
   * The take-off foot's planted ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * Seconds of the take-off foot's stance the run had left at the cut.
   */
  stance: number;

  /**
   * The hips joint where the run planned it at the end of that stance, world
   * metres.
   */
  toeOff: IAutoMovieVector3;
}
