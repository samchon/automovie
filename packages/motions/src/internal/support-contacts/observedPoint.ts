import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { Point } from "./Point";
import type { SupportContactPlace } from "./SupportContactPlace";

/**
 * A contact's entry-time place, copied out of the schedule that observed it.
 */
export function observedPoint(
  place: SupportContactPlace,
  contact: ISupportContactPlaced,
): Point {
  const at: Point = place(contact);
  return at === null ? null : { x: at.x, y: at.y, z: at.z };
}
