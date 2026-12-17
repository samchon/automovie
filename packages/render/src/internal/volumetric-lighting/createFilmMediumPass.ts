import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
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
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.Material> = new THREE.Mesh(
    createScreenPlane("uv"),
    copy,
  );
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  return {
    target: null,
    programs: new Map(),
    copy,
    quad,
    frame,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
}
