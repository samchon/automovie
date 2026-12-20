import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/** Static normal demand and an independent particle projection. */
export interface ISoftBodyPreparedSkinParticle {
  backStop: boolean;
  open(): ISoftBodySkinParticleProjection;
}
