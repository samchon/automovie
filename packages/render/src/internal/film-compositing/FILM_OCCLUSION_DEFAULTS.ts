import type { IAutoMovieFilmShading } from "@automovie/interface";

/**
 * The search settings of a film that states only its occlusion radius.
 *
 * The falloff range and the thin-surface compensation are the defaults of
 * XeGTAO, fitted there against ray-traced references. Beside a thing of any size,
 * from a wire to a wheel, each pixel has to come within two of the 255 levels of a
 * picture of traced rays. A search finds a horizon too low by what its steps miss,
 * and no number of samples averages that away, so every sample takes all the steps.
 * A preview may state fewer.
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
  steps: 64,
};
