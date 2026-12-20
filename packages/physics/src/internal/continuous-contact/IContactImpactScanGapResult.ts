import type { IContactImpactScanEligible } from "./IContactImpactScanEligible";

/**
 * The least gap at a time, the place of the body it is to, how long after it
 * no body can be met, whether every active body was measured exactly (false
 * when at least one body was culled by disjoint bounds), and the bodies'
 * eligibility after it.
 */
export interface IContactImpactScanGapResult extends IContactImpactScanEligible {
  distance: number;
  against: number;
  safe: number;
  exact: boolean;
}
