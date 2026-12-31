import type { ILightPatternGrid } from "./ILightPatternGrid";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { buildLightPatternGrid } from "./buildLightPatternGrid";

let cachedGrid: ILightPatternGrid | undefined;

/**
 * Return the precomputed polar radius and azimuth tables for the
 * `LIGHT_PATTERN_EDGE` × `LIGHT_PATTERN_EDGE` light-pattern grid, building it
 * once and reusing it across all fills.
 */
export function readLightPatternGrid(): ILightPatternGrid {
  if (cachedGrid !== undefined) return cachedGrid;
  cachedGrid = buildLightPatternGrid(LIGHT_PATTERN_EDGE);
  return cachedGrid;
}
