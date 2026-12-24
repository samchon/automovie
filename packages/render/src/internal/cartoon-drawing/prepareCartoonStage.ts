import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
import { CARTOON_LINE_SHADERS } from "./CARTOON_LINE_SHADERS";
import { CARTOON_STAGES } from "./CARTOON_STAGES";
import type { ICartoonStage } from "./ICartoonStage";

/** Return a renderer's line stage with its targets at a raster's size. */
export function prepareCartoonStage(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): ICartoonStage {
  const held: ICartoonStage | undefined = CARTOON_STAGES.get(renderer);
  if (held !== undefined) {
    for (const target of [held.bodies, ...held.marks])
      target.setSize(width, height);
    return held;
  }
  // A half float holds a depth of two metres only to a millimetre.
  const bodies: THREE.WebGLRenderTarget = createTarget(width, height, {
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
  });
  const marks: ICartoonStage["marks"] = [
    createTarget(width, height, { depthBuffer: false }),
    createTarget(width, height, { depthBuffer: false }),
  ];
  const uniforms: Record<string, THREE.IUniform> = {
    tBodies: { value: bodies.texture },
    tMarks: { value: null },
    uPixel: { value: new THREE.Vector2() },
    uWidth: { value: 1 },
    uStroke: { value: 1 },
    uStep: { value: 1 },
    uCrease: { value: 1 },
    uColor: { value: new THREE.Color() },
  };
  const { edges, hold, spread, stroke }: typeof CARTOON_LINE_SHADERS = CARTOON_LINE_SHADERS;
  const materials: THREE.RawShaderMaterial[] = [edges, hold, spread, stroke].map(
    (fragmentShader: string): THREE.RawShaderMaterial =>
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: FILM_RESPONSE_SHADERS.vertex,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        ...(fragmentShader === stroke ? MULTIPLY : { blending: THREE.NoBlending }),
        uniforms,
      }),
  );
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), materials[0]);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  const stage: ICartoonStage = {
    bodies,
    marks,
    materials,
    frame,
    quad,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
  CARTOON_STAGES.set(renderer, stage);
  return stage;
}

function createTarget(
  width: number,
  height: number,
  options: THREE.RenderTargetOptions,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    ...options,
  });
}

/** The colour under a line is multiplied, and its coverage stays. */
const MULTIPLY: THREE.ShaderMaterialParameters = {
  transparent: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.ZeroFactor,
  blendDst: THREE.SrcColorFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};
