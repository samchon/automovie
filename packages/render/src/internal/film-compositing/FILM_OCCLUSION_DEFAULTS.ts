import type { IAutoMovieFilmShading } from "@automovie/interface";

/**
 * The search settings of a film that states only its occlusion radius.
 *
 * The falloff range and the thin-surface compensation are the defaults of
 * XeGTAO, fitted there against ray-traced references. Eight steps have to come
 * within 0.05 of traced rays on average beside a corner of two walls and in the
 * crease under a cylinder, and within 0.01 on the open floor beside it. A search
 * finds a horizon too low by what its steps miss, and no number of samples averages
 * that away: the floor of a hole half as deep as its radius was read once, 0.12 off
 * its traced rays. A film that needs such a floor, or each pixel within two of 255
 * levels, states 64.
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
