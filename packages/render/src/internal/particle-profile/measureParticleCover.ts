import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/**
 * Cover of a particle at a distance from its centre, both in shares.
 *
 * Between two steps the cover follows `3t² - 2t³`, the `smoothstep` of a
 * shader, so the calculation and the drawn picture agree.
 *
 * @param radius Distance from the centre in shares of the particle's extent.
 */
export function measureParticleCover(
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[],
  radius: number,
): number {
  const next: number = profile.findIndex((step) => radius <= step.radius);
  if (next < 0) return 0;
  const end: IAutoMovieEffectRecipe.IParticleCover = profile[next]!;
  if (next === 0) return end.cover;
  const start: IAutoMovieEffectRecipe.IParticleCover = profile[next - 1]!;
  const t: number = (radius - start.radius) / (end.radius - start.radius);
  return start.cover + (end.cover - start.cover) * t * t * (3 - 2 * t);
}
