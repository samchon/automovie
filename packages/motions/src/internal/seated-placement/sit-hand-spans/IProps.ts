import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * What a sit's legs and hands are prepared from.
 */
export interface IProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The sit's posture at a second since its start, its legs, root and trunk
   * as it lowers them, before its legs' trajectory; its arms are not read.
   */
  lowered(t: number): IAutoMovieMotionHumanPosture;

  /**
   * The displayed pose the sit is entered with.
   */
  entry: IAutoMoviePose;

  /** Whether the shoulder girdle leaves an active pose during lowering. */
  releasing: boolean;

  /**
   * Whether a hand has an armrest.
   */
  armrest(side: AutoMovieHumanSide): boolean;

  /**
   * The seat's contact, seconds since the sit's start.
   */
  contact: number;

  /**
   * The second the body is seated.
   */
  descent: number;

  /**
   * The sit's length, seconds.
   */
  duration: number;

  /**
   * The share of the descent a hand bound for an armrest leaves its hang at,
   * the law's own.
   */
  reaching: number;
}
