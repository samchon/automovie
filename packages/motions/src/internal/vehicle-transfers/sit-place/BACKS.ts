import type { BACKSEntryItem } from "./BACKSEntryItem";
import type { IBACKSEntryItem } from "./IBACKSEntryItem";

/**
 * Seated pitch and trunk angles of each back the sit settles into, degrees:
 * `upright`, `lean` (back onto a backrest) and `slump` (provisional).
 */
export const BACKS: Readonly<Record<BACKSEntryItem, IBACKSEntryItem>> = {
  upright: { pitch: 0, joints: {} },
  lean: { pitch: -12, joints: {} },
  slump: { pitch: -10, joints: { chest: [12, 0, 0], spine: [8, 0, 0] } },
};
