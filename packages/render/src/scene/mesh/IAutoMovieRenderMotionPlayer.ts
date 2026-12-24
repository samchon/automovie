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
   */
  readonly done: Promise<void>;

  /**
   * Wait until the motion is prepared from its start through a second.
   *
   * What is played there no longer changes, so a picture is the same as one
   * drawn after `done`. A sample played sooner is solved as `applySample` solves
   * it. Rejects as `done` does.
   */
  readonly ready: (second: number) => Promise<void>;
}
