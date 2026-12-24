import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { editShader } from "../shader-program/editShader";
import { FILM_SAMPLE_UNIFORM } from "./FILM_SAMPLE_UNIFORM";
import type { IShadowMask } from "./IShadowMask";

/**
 * Let a shadow program stop only the share of light its caster stops.
 *
 * A shadow map holds one depth a texel, so a caster of opacity `a` writes a
 * share `a` of its texels: those whose threshold in the ordered 8 by 8 matrix
 * lies below `a`. The filter that reads the map then finds `1 - a` of the light,
 * in steps of 1/64. Each sample of a frame raises all thresholds by another whole
 * number of steps around the matrix, so that every texel is written in its share of
 * the samples and the mean has finer steps.
 *
 * @reference B. E. Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE International Conference on Communications 1 (1973), 26-11 to 26-15: the ordered matrix.
 */
export function ditherShadowCoverage(
  shader: IAutoMovieRenderMaterialShaderSource,
  mask: Pick<IShadowMask, "passing">,
): void {
  shader.uniforms.automovieShadowPassing = mask.passing;
  shader.uniforms.automovieFilmSample = FILM_SAMPLE_UNIFORM;
  shader.fragmentShader = editShader(shader.fragmentShader, [
    { place: "common", after: THRESHOLD },
    { place: "alphatest_fragment", after: DISCARD },
  ]);
}

/** The matrix by its recursion: each finer level adds a quarter of the last. */
const THRESHOLD: string = `uniform float automovieShadowPassing;
uniform float automovieFilmSample[1];
float automovieBayer2(vec2 cell) {
  cell = mod(floor(cell), 2.0);
  return fract(cell.x * 0.5 + cell.y * cell.y * 0.75);
}
float automovieBayer8(vec2 cell) {
  return automovieBayer2(cell * 0.25) / 16.0 + automovieBayer2(cell * 0.5) / 4.0 + automovieBayer2(cell);
}`;

const DISCARD: string = `if (automovieShadowPassing >= 0.0 &&
  diffuseColor.a * (1.0 - automovieShadowPassing) <= fract(automovieBayer8(gl_FragCoord.xy) + floor(fract(automovieFilmSample[0] * 0.61803399) * 64.0) / 64.0) + 0.5 / 64.0) discard;`;
