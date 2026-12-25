import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createFullFrame } from "../raster-processing/createFullFrame";
import type { IFilmMediumPass } from "./IFilmMediumPass";

/**
 * Open a medium pass: its copy program and its full-frame quad in a scene of
 * its own. Nothing is allocated on the GPU yet; the march target and programs
 * wait for the first scene that carries a medium.
 */
export function createFilmMediumPass(): IFilmMediumPass {
  const copy: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: FILM_RESPONSE_SHADERS.downsample,
    uniforms: { tSource: { value: null } },
    depthTest: false,
    depthWrite: false,
  });
  return {
    target: null,
    programs: new Map(),
    hazes: new Map(),
    copy,
    ...createFullFrame<THREE.Material>("uv", copy),
  };
}
