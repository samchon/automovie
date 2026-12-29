import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedParticleTransmittance } from "./IPreparedParticleTransmittance";
import { PARTICLE_PROFILE } from "./PARTICLE_PROFILE";
import { evaluateParticleTransmittance } from "./evaluateParticleTransmittance";
import { prepareParticleTransmittanceState } from "./prepareParticleTransmittanceState";

/**
 * Prepare the share of light that passes an effect's particles on the way from
 * a point to the camera, from zero through one.
 *
 * Each particle is a flat disc of its own size and opacity, turned and
 * stretched as it is drawn. Drawn one over the other, the discs a sight line
 * crosses let through the product of `1 - opacity`. The
 * order does not matter, and particles behind the point or the camera take
 * nothing.
 *
 * @reference [Porter and Duff (1984), "Compositing Digital Images"](https://doi.org/10.1145/800031.808606):
 *   multiplicative transmittance `1 - alpha` of over-composited layers
 * @reference [Akenine-Möller, Haines and Hoffman, "Real-Time Rendering"](https://www.realtimerendering.com/):
 *   billboarded particle discs intersected along the camera sight ray
 * @param profile Cover of a particle from its centre to its rim.
 * @param turn How the particles in the air are turned; absent, to the camera.
 * @returns A reader of world points in metres.
 */
export function prepareParticleTransmittance(
  camera: IAutoMovieResolvedCamera,
  particles: readonly IAutoMovieEffectParticle[],
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] = PARTICLE_PROFILE,
  turn?: IAutoMovieEffectRecipe.IParticle["turn"],
): (point: IAutoMovieVector3) => number {
  const state: IPreparedParticleTransmittance =
    prepareParticleTransmittanceState(camera, particles, profile, turn);
  return (point: IAutoMovieVector3): number =>
    evaluateParticleTransmittance(state, point);
}
