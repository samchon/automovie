import type { IAutoMovieFilmShading } from "@automovie/interface";

/**
 * The search settings of a film that states only its occlusion radius.
 *
 * The falloff range and the thin-surface compensation are the defaults of
 * XeGTAO, fitted there against ray-traced references. Four directions of eight
 * steps have to come within 0.05 of traced rays on average beside a corner of two
 * walls and in the crease under a cylinder, and within 0.01 on the open floor
 * beside it.
 *
 * @reference XeGTAO, https://github.com/GameTechDev/XeGTAO at a5b1686c,
 *   `XeGTAO.h`, `XE_GTAO_DEFAULT_FALLOFF_RANGE` and
 *   `XE_GTAO_DEFAULT_THIN_OCCLUDER_COMPENSATION`
 */
export const FILM_OCCLUSION_DEFAULTS: Required<
  Omit<IAutoMovieFilmShading.IOcclusion, "radius">
> = {
  falloff: 0.615,
  thin: 0,
  directions: 4,
  steps: 8,
};
