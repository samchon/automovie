import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import type { IMediumLight } from "./IMediumLight";
import { buildMediumShader } from "./buildMediumShader";
import { readMediumLightSignature } from "./readMediumLightSignature";

/**
 * The march program for these lights, compiled once per light signature
 * with `uniforms` as its record, or the one compiled earlier with this draw's
 * values written into its record, since the renderer keeps the uniform record
 * a program was compiled with.
 */
export function prepareFilmMediumProgram(
  pass: Pick<IFilmMediumPass, "programs">,
  lights: readonly IMediumLight[],
  uniforms: Record<string, THREE.IUniform>,
): THREE.RawShaderMaterial {
  const signature: string = readMediumLightSignature(lights);
  const program: THREE.RawShaderMaterial | undefined =
    pass.programs.get(signature);
  if (program !== undefined) {
    for (const [name, uniform] of Object.entries(uniforms))
      program.uniforms[name]!.value = uniform.value;
    return program;
  }
  const compiled: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: buildMediumShader(lights),
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  pass.programs.set(signature, compiled);
  return compiled;
}
