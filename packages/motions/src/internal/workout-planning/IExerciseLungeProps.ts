import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What the exercise hands the lunge.
 */
export interface IExerciseLungeProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture the exercise starts from.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * The feet at the entry.
   */
  stance: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * The heading's forward, world.
   */
  forward: IAutoMovieVector3;

  /**
   * The leg that steps out.
   */
  lead: AutoMovieHumanSide;

  /**
   * The ratio of the way into any repetition's low position at a second.
   */
  any: (t: number) => number;

  /**
   * The manner's extent.
   */
  extent: number;

  /**
   * The clock's duration, seconds.
   */
  duration: number;
}
