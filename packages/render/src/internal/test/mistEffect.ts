import type { IAutoMovieCompiledEffect, IAutoMovieEffectRecipe } from "@automovie/interface";

/** A stationary burst that lives for the full two-second cue. */
export function mistEffect(
  profile?: IAutoMovieEffectRecipe.IParticle["profile"],
): IAutoMovieCompiledEffect {
  return {
    version: 1, id: "mist", zone: "yard", kind: "particles", digest: "digest", seed: 4,
    start: 0, end: 2, fixedStepDuration: 0.125, intensity: { from: 1, to: 1 },
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
    recipe: {
      id: "mist", kind: "particles", seed: 1, blend: "alpha",
      budget: { maxParticles: 3 }, emission: { burst: 4, rate: 0, duration: 2 },
      motion: { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 },
      particle: {
        lifetime: { min: 2, max: 2 }, size: { min: 1, max: 1 }, opacity: { min: 1, max: 1 },
        color: "#ffffff", ...(profile && { profile }),
      },
    },
  };
}
