import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";

/** Whether a surface stands in its frame as its shape was stated. */
export function isUnbent({ local, shape }: ICrossingSlot): boolean {
  return local === shape.stated.positions;
}
