import type { IClearancePair } from "../clearance/IClearancePair";

/** A pair for the seconds in which it counts. */
export interface IWayPair {
  /** It counts after this second. */
  readonly after: number;
  /** And up to this one. */
  readonly until: number;
  readonly pair: IClearancePair;
}
