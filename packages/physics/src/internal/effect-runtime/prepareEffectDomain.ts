import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Pre-mix a stream seed and constant property domain once per prepared stream. */
export function prepareEffectDomain(seed: number, domain: number): number {
  return AutoMovieGeometryMath.mixSeed(seed, domain);
}
