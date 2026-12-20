import type { ContactImpactBodyBounds } from "./ContactImpactBodyBounds";
import type { ContactImpactBodyFrames } from "./ContactImpactBodyFrames";
import type { IContactImpactScanState } from "./IContactImpactScanState";
import type { IContactImpactScanStep } from "./IContactImpactScanStep";

/**
 * One weapon's scan of one search: its initial contact, then one grid step a
 * call. The grid is the search's, `start + k * step` clipped to the span's
 * end, so the scans of one search read the same times at the same step. The
 * state of a scan is a value each call takes and gives.
 */
export interface IContactImpactScan {
  /**
   * The state before any step, with the weapon's initial contact at the
   * search's start when the scan begins there.
   */
  start(bodyBounds?: ContactImpactBodyBounds): IContactImpactScanStep;

  /**
   * Read the next grid step: the contact whose crossing lies in the bracket
   * it closes, or none when the step is clear. A contact found by a peer
   * can shorten the bracket to its own impact time.
   */
  advance(
    state: IContactImpactScanState,
    limit?: number,
    posed?: ContactImpactBodyFrames,
    bodyBounds?: ContactImpactBodyBounds,
  ): IContactImpactScanStep;
}
