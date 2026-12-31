import type { ICrossingSlot } from "./ICrossingSlot";

/**
 * Whether the box of a placed part has no end along some axis.
 *
 * Its vertices or their error then overflow, so no test of its triangles means anything.
 */
export function isCrossingBoxOpen({ box }: ICrossingSlot): boolean {
  for (let axis: number = 0; axis < 3; ++axis)
    if (box[axis] === -Infinity || box[axis + 3] === Infinity) return true;
  return false;
}
