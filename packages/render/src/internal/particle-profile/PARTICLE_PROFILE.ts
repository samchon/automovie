import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/**
 * The default disc profile of a particle whose recipe states none: a soft-rim
 * billboard sprite in dimensionless shares of quad extent, holding for any
 * positive particle size.
 *
 * - `0.5`: half-extent of the unit quad `[-0.5, 0.5]^2` (maximum inscribed
 *   circle radius before clipping the quad boundary), where cover reaches 0.
 * - `0.28`: chosen soft-rim core radius (56% of the inscribed radius), leaving
 *   the outer 44% radial rim for a smooth cubic falloff from full cover to 0.
 */
export const PARTICLE_PROFILE: readonly IAutoMovieEffectRecipe.IParticleCover[] = [
  { radius: 0.28, cover: 1 },
  { radius: 0.5, cover: 0 },
];
