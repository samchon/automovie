import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "../film-compositing/FILM_RESPONSE_SHADERS";
import { createFullFrame } from "../raster-processing/createFullFrame";
import { CARTOON_LINE_SHADERS } from "./CARTOON_LINE_SHADERS";
import { CARTOON_STAGES } from "./CARTOON_STAGES";
import type { ICartoonStage } from "./ICartoonStage";
import { disposeCartoonStage } from "./disposeCartoonStage";

/** Return a renderer's line stage with its targets at a raster's size. */
export function prepareCartoonStage(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
  slots: number,
): ICartoonStage {
  const held: ICartoonStage | undefined = CARTOON_STAGES.get(renderer);
  // Adjacent texels hold surface and ink. A row fits a whole number of pairs.
  const columns: number = Math.ceil(Math.sqrt(slots / 2));
  const rows: number = slots === 0 ? 0 : Math.ceil(slots / columns);
  if (held !== undefined && (held.ink?.image.width ?? 0) === 2 * columns &&
      (held.ink?.image.height ?? 0) === rows) {
    for (const target of [held.bodies, ...held.marks])
      target.setSize(width, height);
    return held;
  }
  if (held !== undefined) disposeCartoonStage(renderer);
  const ink: THREE.DataTexture | null = slots === 0 ? null : new THREE.DataTexture(
    new Float32Array(8 * columns * rows), 2 * columns, rows, THREE.RGBAFormat, THREE.FloatType,
  );
  // A half float holds a depth of two metres only to a millimetre.
  const bodies: THREE.WebGLRenderTarget = createTarget(width, height, {
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
  });
  // Only material-specific lines need exact slot numbers and unrounded widths.
  const options: THREE.RenderTargetOptions = {
    depthBuffer: false,
    type: ink === null ? THREE.UnsignedByteType : THREE.FloatType,
  };
  const marks: ICartoonStage["marks"] = [
    createTarget(width, height, options),
    createTarget(width, height, options),
  ];
  const uniforms: Record<string, THREE.IUniform> = {
    tBodies: { value: bodies.texture },
    tMarks: { value: null },
    tInk: { value: ink },
    uBounds: { value: new THREE.Vector4() },
    uWidest: { value: 1 },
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
        defines: ink === null ? {} : { MATERIAL_INK: 1 },
        vertexShader: FILM_RESPONSE_SHADERS.vertex,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        ...(fragmentShader === stroke ? MULTIPLY : { blending: THREE.NoBlending }),
        uniforms,
      }),
  );
  const stage: ICartoonStage = {
    bodies,
    ink,
    hidden: new THREE.MeshBasicMaterial({ visible: false }),
    marks,
    materials,
    ...createFullFrame("uv", materials[0]!),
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
