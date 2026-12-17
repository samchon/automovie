import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";
import type { ISupportStationClearance } from "./ISupportStationClearance";

/** The film clock and material contacts a stationary projection must preserve. */
export interface ISupportStationOptions {
  /** Film second at the start of the action. */
  offset: number;

  /** Whether this contact must stay on its fixed material point. */
  fixed(contact: ISupportContactPlaced): boolean;

  /** What the interval keeps clear besides its stations; nothing when absent. */
  clearance?: ISupportStationClearance;
}
