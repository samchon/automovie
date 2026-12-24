import type { IClearancePair } from "../clearance/IClearancePair";

/** A pair for the seconds in which it counts. */
export interface IWayPair {
  /** It counts after this second. */
  readonly after: number;
  /** And up to this one. */
  readonly until: number;
  readonly pair: IClearancePair;
  /**
   * Metres beyond its gap that the declared way keeps at the start and at the end, or
   * infinity where the pair does not count.
   */
  readonly held: readonly [start: number, end: number];
  /** Metres below which a missing length is rounding. */
  readonly rounding: number;
}
