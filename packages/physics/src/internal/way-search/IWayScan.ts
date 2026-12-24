import type { IWayBreach } from "./IWayBreach";
import type { IWayLimit } from "./IWayLimit";

/** What was read of one way over the whole interval. */
export interface IWayScan {
  readonly breaches: readonly IWayBreach[];
  readonly limits: readonly IWayLimit[];
  /** Least distance beyond the gaps, metres, both ends included. */
  readonly least: number;
}
