import type { AutoMovieCompilerSide, IAutoMovieStagedSampleBody } from "@automovie/interface";

/**
 * Draws the samples of a motion whose skin is prepared.
 *
 * What the skin does by itself, its contacts and correctives, lies between two solved
 * keys, within 5 mm or a fiftieth of the reach of its folds, whichever is less. The
 * frames, channels and driven shapes are those of the sample.
 */
export interface IAutoMovieRenderBodyPlayer {
  /**
   * Draw the sample of a second of the motion. Until its keys are there, the skin is
   * solved for it.
   *
   * @param side The side that is read where a value jumps. Absent, the right one.
   * @throws If the second lies outside the prepared ones.
   */
  write(sample: IAutoMovieStagedSampleBody, second: number, side?: AutoMovieCompilerSide): void;

  /** Settles when the whole motion is prepared or stopped. Rejects if that failed. */
  readonly done: Promise<void>;

  /** Settles when no later key can change what is drawn at a second. */
  readonly ready: (second: number) => Promise<void>;

  /** Wait for no more keys. Those that are there still play. */
  readonly stop: () => void;
}
