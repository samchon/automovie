import type { IAutoMovieProceduralSurface } from "@automovie/interface";

import { PROCEDURAL_PATTERN_BODIES } from "./PROCEDURAL_PATTERN_BODIES";

/**
 * The GLSL function `float proceduralPatternImplementation( vec3 p )` of one
 * procedural kind, reading the uniforms `applyProceduralSurface` binds: the
 * seed `uProceduralSeed`, the feature size `uProceduralScale` and the axis
 * frame `uProceduralAlong`, `uProceduralAcross` and `uProceduralNormal`.
 *
 * Each body is the engine's `proceduralPatternImplementation` for that kind written
 * in GLSL over `AutoMovieRenderProceduralNoiseGlsl`, with the same constants and
 * the same operation order, so the value differs from the CPU reference only by
 * 32-bit float rounding. Only the material's own kind is compiled.
 */
export function proceduralPatternGlsl(
  kind: IAutoMovieProceduralSurface["kind"],
): string {
  return [
    "uniform uint uProceduralSeed;",
    "uniform float uProceduralScale;",
    "uniform vec3 uProceduralAlong;",
    "uniform vec3 uProceduralAcross;",
    "uniform vec3 uProceduralNormal;",
    "float autoMovieProceduralPattern( vec3 p ) {",
    "\tfloat s = uProceduralScale;",
    PROCEDURAL_PATTERN_BODIES[kind],
    "}",
  ].join("\n");
}
