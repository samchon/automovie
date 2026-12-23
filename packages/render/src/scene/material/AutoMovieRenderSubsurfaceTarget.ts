import { SUBSURFACE_TARGET } from "../../internal/subsurface-scattering/SUBSURFACE_TARGET";

/**
 * The line of three's physical program that subsurface shading follows: the sum
 * of a fragment's direct and indirect diffuse light. The spread light takes its
 * place in a beauty draw.
 */
export const AutoMovieRenderSubsurfaceTarget: "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;" =
  SUBSURFACE_TARGET;
