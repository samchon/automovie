import type { IAutoMovieMeshDefect } from "@automovie/interface";

/**
 * Every mesh defect kind the palette colours, in the palette's order.
 */
export const DEFECT_KINDS: readonly IAutoMovieMeshDefect.Kind[] = [
  "open",
  "non-manifold",
  "inconsistent",
  "degenerate",
  "sliver",
];
