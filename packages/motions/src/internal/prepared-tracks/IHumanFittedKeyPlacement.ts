/**
 * A path's keys to place, each fitted once when its second is placed.
 */
export interface IHumanFittedKeyPlacement<K> {
  /** The seconds that must be keys, increasing, at least two. */
  times: readonly number[];

  /** The key at a second, fitted once when the second becomes a key. */
  fit(time: number): K;

  /**
   * The curve the evaluator reads through these keys at these seconds, as its
   * error at a second in shares of its bound; 1 or less is within it.
   */
  error(keys: readonly K[], times: readonly number[]): (t: number) => number;
}
