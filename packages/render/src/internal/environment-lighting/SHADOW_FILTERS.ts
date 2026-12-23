import type { IAutoMovieRenderCapabilities } from "@automovie/interface";

/**
 * Shadow filters three.js draws for each kind of light: its variance filter
 * blurs one plane, so a point light's cube takes none, and a rectangular area
 * light casts no shadow.
 */
export const SHADOW_FILTERS: IAutoMovieRenderCapabilities["shadowFilters"] = {
  directional: ["pcf", "vsm"],
  spot: ["pcf", "vsm"],
  point: ["pcf"],
};
