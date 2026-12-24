import type { IWayFound } from "./IWayFound";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySite } from "./IWaySite";

/** What was tried beside one breach. */
export interface IWayPass {
  readonly site: IWaySite;
  /** Departures that leave the shifts of the site as they are, where the shifts alone gave no way. */
  readonly frees: readonly Float64Array[];
  /** The cheapest way so far. */
  readonly best: IWayFound | null;
  /** What the nearest pose misses, or `null` when a pose was clear. */
  readonly miss: IWayMiss | null;
}
