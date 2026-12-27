import type { IFrameShares } from "./IFrameShares";

/** A tie at one second. */
export interface ITieWay {
  /** Its pull, newtons. */
  readonly pull: number;

  /** How much longer its way is than the tie, metres. */
  readonly excess: number;

  /** Unit directions from each point to the next, three numbers each. */
  readonly directions: Float64Array;

  /** Its points, one frame each. */
  readonly points: readonly Float64Array[];

  /** What carries each of them. */
  readonly shares: readonly (IFrameShares | null)[];
}
