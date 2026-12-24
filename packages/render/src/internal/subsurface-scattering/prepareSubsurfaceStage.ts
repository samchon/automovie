import * as THREE from "three";

import { FILM_SAMPLE_UNIFORM } from "../environment-lighting/FILM_SAMPLE_UNIFORM";
import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
import type { ISubsurfaceStage } from "./ISubsurfaceStage";
import { SUBSURFACE_BLUR_SHADER } from "./SUBSURFACE_BLUR_SHADER";
import { SUBSURFACE_STAGES } from "./SUBSURFACE_STAGES";

/** Return a renderer's stage with its targets at a raster's size. */
export function prepareSubsurfaceStage(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): ISubsurfaceStage {
  const held: ISubsurfaceStage | undefined = SUBSURFACE_STAGES.get(renderer);
  if (held !== undefined) {
    if (held.light.width !== width || held.light.height !== height) {
      held.light.setSize(width, height);
      held.spread.setSize(width, height);
    }
    return held;
  }
  const options: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  };
  const light: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(
    width,
    height,
    {
      ...options,
      count: 2,
      depthTexture: new THREE.DepthTexture(width, height),
    },
  );
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: SUBSURFACE_BLUR_SHADER,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tLight: { value: light.textures[0] },
      tSpread: { value: light.textures[1] },
      tDepth: { value: light.depthTexture },
      uProjection: { value: new THREE.Matrix4() },
      uInverseProjection: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Vector4() },
      automovieFilmSample: FILM_SAMPLE_UNIFORM,
    },
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), material);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  const stage: ISubsurfaceStage = {
    light,
    spread: new THREE.WebGLRenderTarget(width, height, {
      ...options,
      depthBuffer: false,
    }),
    material,
    frame,
    quad,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
  SUBSURFACE_STAGES.set(renderer, stage);
  return stage;
}
