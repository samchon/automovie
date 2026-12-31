/** A place inside two bodies. */
export interface IRoomPlace {
  /** The place in the world, metres. */
  readonly point: readonly [number, number, number];

  /** Metres that it lies below both surfaces at least. */
  readonly depth: number;

  /** Metres that the pair admits there. */
  readonly allowed: number;
}
