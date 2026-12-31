import type { ISweepPair } from "./ISweepPair";

/** The first contact among the pairs that require advancement. */
export interface ISweepMeeting {
  readonly phase: number;
  readonly pair: ISweepPair;
  /** Whether the pair touches, or its distance could not be decided there. */
  readonly certain: boolean;
}
