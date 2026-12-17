import { type SupportContactPlace } from "./SupportContactPlace";
import type { SupportFloorLaid } from "./SupportFloorLaid";

/**
 * A key's place lookup, by the floor places laid so far.
 */
export type SupportStepLocated = (
  laid: SupportFloorLaid,
) => SupportContactPlace;
