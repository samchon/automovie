/** What moves together at a touch: some points by their shares, and a rigid body on the other side. */
export interface ILooseLever {
  /** Numbers of the points. */
  readonly points: readonly number[];

  /** Their shares. Those of the first side add up to 1, those of the second to -1. */
  readonly shares: readonly number[];

  /** Number of the rigid body that is the second side, or -1. */
  readonly rigid: number;

  /** From its centre of mass to the touch, metres in the world. */
  readonly arm: readonly [number, number, number];

  /** The side that goes on as if nothing had met it, 0 for the first and 1 for the second, or `null` when both answer. */
  readonly still: 0 | 1 | null;
}
