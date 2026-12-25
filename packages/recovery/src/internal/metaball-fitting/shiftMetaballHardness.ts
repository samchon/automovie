import { AutoMovieGeometryMath } from "@automovie/geometry";

import { METABALL_START_HARDNESS } from "./METABALL_START_HARDNESS";

/** How far `log(a - 1)` of a hardness `a` lies from its start. */
export function shiftMetaballHardness(hardness: number): number {
  return AutoMovieGeometryMath.log(
    (hardness - 1) / (METABALL_START_HARDNESS - 1),
  );
}
