import type { IFrameShares } from "./IFrameShares";

/** A tie at one second. */
export interface ITieWay {
  /** Its pull, newtons. */
  readonly pull: number;

  /** How much longer its way is than the tie, metres. */
  readonly excess: number;

  /** The same as a share of the tie. */
  readonly strain: number;

  /** What its strain and the rate of it give at a size of 1, newtons. Only a taut tie pulls so, and none below 0. */
  readonly tension: number;

  /** Unit directions from each point to the next, three numbers each. */
  readonly directions: Float64Array;

  /** Its points, one frame each. */
  readonly points: readonly Float64Array[];

  /** What carries each of them. */
  readonly shares: readonly (IFrameShares | null)[];
}
