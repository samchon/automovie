import type { IAutoMovieProductionRenderTier } from "@automovie/interface";

/**
 * The tier an omitted declaration means: exact final output.
 */
export const FINAL_RENDER_TIER: Readonly<IAutoMovieProductionRenderTier> = {
  kind: "final",
  resolutionScale: 1,
  frameStep: 1,
};
