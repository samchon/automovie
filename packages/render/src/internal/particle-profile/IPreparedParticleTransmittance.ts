import type {
  IAutoMovieEffectRecipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedParticleDisc } from "./IPreparedParticleDisc";

/**
 * Prepared particle transmittance state bound to one camera pose, with
 * conservative 6-bit world-axis separating-plane masks over two contiguous
 * disc halves (`[0, mid)` and `[mid, discs.length)`).
 */
export interface IPreparedParticleTransmittance {
  readonly cameraPosition: IAutoMovieVector3;
  readonly profile: readonly IAutoMovieEffectRecipe.IParticleCover[];
  readonly safeMaxProfileRadiusSq: number;
  readonly discs: readonly IPreparedParticleDisc[];
  readonly mid: number;
  readonly mask0: number;
  readonly mask1: number;
}
