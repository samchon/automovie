import { RELIEF_WEIGHT_TARGET } from "../../internal/surface-shaders/RELIEF_WEIGHT_TARGET";

/**
 * The native normal-map slope scale line, after which per-vertex relief
 * applies. Detail blends remain downstream of this boundary and retain their
 * own scale.
 */
export const AutoMovieRenderReliefWeightTarget: typeof RELIEF_WEIGHT_TARGET =
  RELIEF_WEIGHT_TARGET;
