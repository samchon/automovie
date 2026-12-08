/**
 * A path's placed keys.
 */
export interface IHumanFittedKeys<K> {
  /** The key seconds, increasing. */
  times: number[];

  /** The key fitted at each second, in the same order. */
  keys: K[];
}
