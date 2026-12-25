
import type { IAutoMovieRenderFigureBonePlacement } from "../../scene/skeletal/IAutoMovieRenderFigureBonePlacement";
import { validatePlacement } from "./validatePlacement";

/** Index a complete borrowed pose by name, admitting extra joints. */
export function indexHumanPolygonPose(
  posed: readonly IAutoMovieRenderFigureBonePlacement[],
  required: readonly string[],
): ReadonlyMap<string, IAutoMovieRenderFigureBonePlacement> {
  const placements: Map<string, IAutoMovieRenderFigureBonePlacement> = new Map();
  for (const placement of posed) {
    if (placements.has(placement.bone))
      throw new Error(
        `Invalid or duplicate polygon placement: ${placement.bone}`,
      );
    validatePlacement(placement);
    placements.set(placement.bone, placement);
  }
  for (const bone of required)
    if (!placements.has(bone))
      throw new Error(`Missing polygon placement: ${bone}`);
  return placements;
}
