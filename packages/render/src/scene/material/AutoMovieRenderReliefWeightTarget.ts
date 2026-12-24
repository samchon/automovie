import { SHADER_LINES } from "../../internal/shader-program/SHADER_LINES";

/**
 * The native normal-map slope scale line, after which per-vertex relief
 * applies. Detail blends remain downstream of this boundary and retain their
 * own scale.
 */
export const AutoMovieRenderReliefWeightTarget: "mapN.xy *= normalScale;" =
  SHADER_LINES.normalSlopes.text;
