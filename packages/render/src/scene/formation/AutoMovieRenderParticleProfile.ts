import { PARTICLE_PROFILE } from "../../internal/particle-profile/PARTICLE_PROFILE";
import { findParticleProfileFault } from "../../internal/particle-profile/findParticleProfileFault";
import { measureParticleCover } from "../../internal/particle-profile/measureParticleCover";
import { prepareParticlePlacement } from "../../internal/particle-profile/prepareParticlePlacement";
import { prepareParticleTransmittance } from "../../internal/particle-profile/prepareParticleTransmittance";
import { readParticleProfile } from "../../internal/particle-profile/readParticleProfile";

/** Particle billboard profile, placement and transmittance for instanced effect drawing. */
export namespace AutoMovieRenderParticleProfile {
  export const DEFAULT = PARTICLE_PROFILE;
  export const fault = findParticleProfileFault;
  export const cover = measureParticleCover;
  export const preparePlacement = prepareParticlePlacement;
  /** The profile of a recipe's particle, also of one with a shape of its own. */
  export const read = readParticleProfile;
  /** The share of light that passes the particles from any point to the camera. */
  export const prepareTransmittance = prepareParticleTransmittance;
}
