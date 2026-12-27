import type { ICrossingPart } from "../surface-crossing/ICrossingPart";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { poseCrossingPart } from "../surface-crossing/poseCrossingPart";
import type { IGapSide } from "./IGapSide";
import { isUnbent } from "./isUnbent";

/**
 * Read a surface for a proof. An unbent one keeps the tree of its shape, so none of its vertices
 * is carried anywhere.
 */
export function readGapSide(slot: ICrossingSlot): IGapSide {
  if (isUnbent(slot))
    return { tree: slot.shape.form().tree, points: slot.local, frame: slot.place };
  const { tree, positions }: ICrossingPart = poseCrossingPart(slot);
  return {
    tree,
    points: positions,
    frame: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0),
  };
}
