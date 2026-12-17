import * as THREE from "three";

import { createScreenPlane } from "../raster-processing/createScreenPlane";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { ITransitionDisplays } from "./ITransitionDisplays";
import { createDisplayCompositor } from "./createDisplayCompositor";

/**
 * Open a transition's held displays with the replay quad in its scene and
 * 1 × 1 fade and dissolve compositors; nothing is allocated on the GPU yet.
 */
export function createTransitionDisplays(): ITransitionDisplays {
  const overlay: THREE.Scene = new THREE.Scene();
  const copies: (THREE.FramebufferTexture | undefined)[] = [];
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: FILM_RESPONSE_SHADERS.downsample,
    uniforms: { tSource: { value: null } },
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), material);
  const frame: THREE.Scene = new THREE.Scene();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0,
    1,
  );
  const fade: IDisplayCompositor = createDisplayCompositor(1, 1);
  const dissolve: IDisplayCompositor = createDisplayCompositor(1, 1);
  quad.frustumCulled = false;
  frame.add(quad);
  return { overlay, copies, material, quad, frame, camera, fade, dissolve };
}
