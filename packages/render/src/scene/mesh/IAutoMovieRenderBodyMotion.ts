import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

/** A compiled motion from which the skin of one body is prepared before it plays. */
export interface IAutoMovieRenderBodyMotion {
  /** The motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** Number of the body in it. */
  readonly body: number;

  /** The seconds that are played, both ends included. */
  readonly interval: IAutoMovieMotionInterval;

  /** Read the body at one of those seconds. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagedSampleBody;
}
