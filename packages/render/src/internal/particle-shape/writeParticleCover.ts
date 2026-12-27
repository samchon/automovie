import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/**
 * GLSL function `automovieParticleCover(radius)` of one profile, equal to the
 * `cover` of `AutoMovieRenderParticleProfile`. Without a profile, as of a shape
 * with an outline of its own, everything is covered.
 */
export function writeParticleCover(
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] | null,
): string {
  if (profile === null)
    return "float automovieParticleCover(float radius) { return 1.0; }";
  const steps: string[] = profile.map((
    { radius, cover },
    index: number,
  ): string => {
    if (index === 0)
      return `  if (radius <= ${literal(radius)}) return ${literal(cover)};`;
    const start: IAutoMovieEffectRecipe.IParticleCover = profile[index - 1]!;
    return `  if (radius <= ${literal(radius)}) return mix(${literal(start.cover)}, ${literal(cover)}, smoothstep(${literal(start.radius)}, ${literal(radius)}, radius));`;
  });
  return ["float automovieParticleCover(float radius) {", ...steps, "  return 0.0;", "}"].join(
    "\n",
  );
}

function literal(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}
