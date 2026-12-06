import * as THREE from "three";

import { AutoMovieRenderFilmResponseShaders } from "../../scene/AutoMovieRenderFilmResponseShaders";
import { createDisplayCompositor } from "./createDisplayCompositor";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * Open a transition's held displays with the replay quad in its scene and
 * 1 × 1 fade and dissolve compositors; nothing is allocated on the GPU yet.
 */
export function createTransitionDisplays(): ITransitionDisplays {
  const overlay: THREE.Scene = new THREE.Scene();
  const copies: (THREE.FramebufferTexture | undefined)[] = [];
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: AutoMovieRenderFilmResponseShaders.vertex,
    fragmentShader: AutoMovieRenderFilmResponseShaders.downsample,
    uniforms: { tSource: { value: null } },
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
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
