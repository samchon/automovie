import type { ISpareRow } from "./ISpareRow";
import { STILL } from "./STILL";

/** Find the first conflicting spare row from an elimination result. */
export function firstJoinConflict(
  spare: readonly ISpareRow[],
  scales: Float64Array,
  free: number,
  wanted: Float64Array,
): ISpareRow | null {
  return (
    spare.find(
      ({ row, rest, scale }) =>
        Math.abs(rest[0]!) >
        STILL * Math.max(scale[0]!, scales[free + row]!, Math.abs(wanted[row]!)),
    ) ?? null
  );
}
