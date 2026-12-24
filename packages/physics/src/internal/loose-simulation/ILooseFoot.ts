/** Where a point or a piece of a cord is nearest to a piece of a cord. */
export interface ILooseFoot {
  /** Shares of both pieces at which the two places lie. Of a point the first is 0. */
  readonly feet: readonly [number, number];

  /** Points that move both places. */
  readonly points: readonly number[];

  /** How the way from the second place to the first moves with each of them. */
  readonly shares: readonly number[];

  /** That way, metres. */
  readonly way: readonly [number, number, number];

  /** Its length. */
  readonly length: number;

  /** Its unit direction. */
  readonly up: readonly [number, number, number];
}
