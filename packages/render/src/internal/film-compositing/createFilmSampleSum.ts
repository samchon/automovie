import * as THREE from "three";

import { AutoMovieRenderFilmResponseShaders } from "../../scene/AutoMovieRenderFilmResponseShaders";
import type { IFilmSampleSum } from "./IFilmSampleSum";

/**
 * Open a sample sum: its accumulation program and its full-frame quad in a
 * scene of its own. No GPU resource is allocated yet, so a film without
 * samples never allocates the float targets.
 */
export function createFilmSampleSum(): IFilmSampleSum {
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: AutoMovieRenderFilmResponseShaders.vertex,
    fragmentShader: AutoMovieRenderFilmResponseShaders.accumulate,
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
    new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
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
