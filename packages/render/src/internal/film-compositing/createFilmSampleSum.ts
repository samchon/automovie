import * as THREE from "three";

import { createFullFrame } from "../raster-processing/createFullFrame";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IFilmSampleSum } from "./IFilmSampleSum";

/**
 * Open a sample sum: its accumulation program and its full-frame quad in a
 * scene of its own. No GPU resource is allocated yet, so a film without
 * samples never allocates the float targets.
 */
export function createFilmSampleSum(): IFilmSampleSum {
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: FILM_RESPONSE_SHADERS.accumulate,
    uniforms: {
      tSum: { value: null },
      tSample: { value: null },
      uFirst: { value: 1 },
      uScale: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
  });
  return { sums: null, material, ...createFullFrame("uv", material) };
}
