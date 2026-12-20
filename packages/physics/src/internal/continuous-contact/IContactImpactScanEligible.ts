import type { IContactImpactScanState } from "./IContactImpactScanState";

/**
 * Which bodies a gap reads.
 */
export type IContactImpactScanEligible = Pick<IContactImpactScanState, "departures" | "ahead">;
