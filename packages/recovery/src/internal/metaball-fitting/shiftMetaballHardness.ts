import { METABALL_START_HARDNESS } from "./METABALL_START_HARDNESS";

/** How far `log(a - 1)` of a hardness `a` lies from its start. */
export function shiftMetaballHardness(hardness: number): number {
  return Math.log((hardness - 1) / (METABALL_START_HARDNESS - 1));
}
