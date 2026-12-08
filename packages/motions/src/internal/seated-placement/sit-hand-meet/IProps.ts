import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * What a hand's meeting with its thigh is read from.
 */
export interface IProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The displayed pose the sit is entered with, whose arm hangs.
   */
  entry: IAutoMoviePose;

  /**
   * The hand's side.
   */
  side: AutoMovieHumanSide;

  /**
   * The last second read, from the sit's start.
   */
  end: number;
}
