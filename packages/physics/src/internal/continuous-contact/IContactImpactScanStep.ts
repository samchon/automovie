import type { IContactImpactHit } from "./IContactImpactHit";
import type { IContactImpactScanState } from "./IContactImpactScanState";

/**
 * What one call found and the state after it.
 */
export interface IContactImpactScanStep {
  /**
   * The state after the call.
   */
  state: IContactImpactScanState;

  /**
   * The contact it found, if any.
   */
  hit: IContactImpactHit | undefined;
}
