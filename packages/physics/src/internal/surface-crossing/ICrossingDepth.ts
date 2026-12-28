/** A place at which one surface lies beyond the other. */
export interface ICrossingDepth {
  /** Metres from the other surface. */
  readonly depth: number;

  /** Metres admitted there. */
  readonly allowed: number;

  /** The place in the world, metres. */
  readonly point: readonly [number, number, number];

  /** The label there on the first surface of the pair, or `null`. */
  readonly labelA: number | null;

  /** The same on the second one. */
  readonly labelB: number | null;
}
