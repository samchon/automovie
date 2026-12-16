import * as THREE from "three";

import { createScreenPlane } from "../raster-processing/createScreenPlane";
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
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), material);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  return {
    sums: null,
    material,
    quad,
    frame,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
}
