import type { IAutoMovieRigSolid } from "@automovie/interface";

import { measureSolid } from "./measureSolid";

/** Measure the volume of solids in cubic metres. One that overlaps another counts in full. */
export function measureSolids(solids: readonly IAutoMovieRigSolid[]): number {
  return solids.reduce(
    (sum, solid) => sum + measureSolid(solid, false).volume,
    0,
  );
}
