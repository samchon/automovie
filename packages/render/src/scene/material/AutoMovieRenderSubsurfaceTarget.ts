import { SHADER_LINES } from "../../internal/shader-program/SHADER_LINES";

/**
 * The line of three's physical program that subsurface shading follows: the sum
 * of a fragment's direct and indirect diffuse light. The spread light takes its
 * place in a beauty draw.
 */
export const AutoMovieRenderSubsurfaceTarget: "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;" =
  SHADER_LINES.diffuseSum.text;
