import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
import { CARTOON_LINE_SHADER } from "./CARTOON_LINE_SHADER";
import { CARTOON_STAGES } from "./CARTOON_STAGES";
import type { ICartoonStage } from "./ICartoonStage";

/** Return a renderer's line stage with its target at a raster's size. */
export function prepareCartoonStage(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): ICartoonStage {
  const held: ICartoonStage | undefined = CARTOON_STAGES.get(renderer);
  if (held !== undefined) {
    held.bodies.setSize(width, height);
    return held;
  }
  // A half float holds a depth of two metres only to a millimetre.
  const bodies: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(
    width,
    height,
    {
      format: THREE.RGFormat,
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    },
  );
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: CARTOON_LINE_SHADER,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    uniforms: {
      tBodies: { value: bodies.texture },
      uSize: { value: new THREE.Vector2() },
      uPixel: { value: new THREE.Vector2() },
      uWidth: { value: 1 },
      uStroke: { value: 1 },
      uColor: { value: new THREE.Color() },
    },
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), material);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  const stage: ICartoonStage = {
    bodies,
    material,
    frame,
    quad,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
  CARTOON_STAGES.set(renderer, stage);
  return stage;
}
