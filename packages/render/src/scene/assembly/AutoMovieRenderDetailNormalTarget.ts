import { SHADER_LINES } from "../../internal/shader-program/SHADER_LINES";

/**
 * The tangent-space projection line of Three's normal-map chunk. Ordered normal
 * blends insert their slope changes immediately before this line.
 */
export const AutoMovieRenderDetailNormalTarget: "normal = normalize( tbn * mapN );" =
  SHADER_LINES.tangentNormal.text;
