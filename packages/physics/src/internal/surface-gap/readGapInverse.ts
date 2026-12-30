import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { invertGapFrame } from "./invertGapFrame";

/** Share the face directions of a placed box, including an unavailable inverse. */
export function readGapInverse(slot: ICrossingSlot): Float64Array | null {
  if (slot.inverse === undefined) slot.inverse = invertGapFrame(slot.place);
  return slot.inverse;
}
