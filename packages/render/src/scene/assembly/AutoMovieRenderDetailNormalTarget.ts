import { DETAIL_NORMAL_TARGET } from "../../internal/surface-shaders/DETAIL_NORMAL_TARGET";

/**
 * The tangent-space projection line of Three's normal-map chunk. Ordered normal
 * blends insert their slope changes immediately before this line.
 */
export const AutoMovieRenderDetailNormalTarget: "normal = normalize( tbn * mapN );" =
  DETAIL_NORMAL_TARGET;
