import type { IAutoMovieMotionSample } from "@automovie/interface";

/** Plays a motion that `IAutoMovieRenderModelInstance.prepareMotion` prepares. */
export interface IAutoMovieRenderMotionPlayer {
  /**
   * Apply one sample.
   *
   * @param second The second of the motion that the sample was read at.
   */
  (sample: IAutoMovieMotionSample, second: number): void;

  /**
   * Resolves once the whole motion is prepared, or once the instance is
   * disposed. Rejects when a pose cannot be solved.
   *
   * A sample played before that is solved as `applySample` solves it.
   */
  readonly done: Promise<void>;
}
