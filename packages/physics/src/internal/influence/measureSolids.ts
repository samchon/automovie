import type { IAutoMovieRigSolid } from "@automovie/interface";

import { prepareFlowSolid } from "./prepareFlowSolid";

/** Measure the volume of solids in cubic metres. One that overlaps another counts in full. */
export function measureSolids(solids: readonly IAutoMovieRigSolid[]): number {
  return solids.reduce(
    (sum, solid) => sum + (prepareFlowSolid(solid, 0)?.volume ?? 0),
    0,
  );
}
