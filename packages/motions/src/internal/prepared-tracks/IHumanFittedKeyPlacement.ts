import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

/**
 * A path's keys to place, each fitted once when its second is placed.
 */
export type IHumanFittedKeyPlacement<K> = {
  /** The seconds that must be keys, increasing, at least two. */
  times: readonly number[];

  /**
   * The curve the evaluator reads through these keys at these seconds, as its
   * error at a second in shares of its bound; 1 or less is within it.
   */
  error(keys: readonly K[], times: readonly number[]): (t: number) => number;
} & (
  | {
      /** Fit an already admitted key at its second. */
      fit(time: number): K;
      fitResult?: never;
    }
  | {
      /** Fit a key or report the first failing joint or contact at its second. */
      fitResult(time: number): IAutoMovieResult<K, IAutoMovieMotionError, K | null>;
      fit?: never;
    }
);
