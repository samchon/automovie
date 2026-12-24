import { DEPTH_NORMALIZATION_RANGE } from "../../internal/render-modes/DEPTH_NORMALIZATION_RANGE";

/**
 * Default 20-metre camera-space depth range of a single picture whose caller
 * states none, for clamp(1 - viewZ / range, 0, 1):
 * white at zero and black at the range or beyond. The shader's normalization is
 * independent of near/far clips, while changing camera pose changes viewZ for
 * the same world point; this constant does not certify identical raster bytes
 * across shots or renderers.
 */
export const AutoMovieRenderDepthNormalizationRange: 20 =
  DEPTH_NORMALIZATION_RANGE;
