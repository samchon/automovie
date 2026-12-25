import * as THREE from "three";

import { createFullFrame } from "../raster-processing/createFullFrame";
import { BEAUTY_DISPLAY_FRAGMENT } from "./BEAUTY_DISPLAY_FRAGMENT";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IBeautyDisplay } from "./IBeautyDisplay";

/**
 * Open the copy's program and quad; the frame is made by the first draw.
 *
 * The copy tests depth against nothing, because a disabled depth test would
 * also disable the depth it writes.
 */
export function createBeautyDisplay(): IBeautyDisplay {
  const material: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    fragmentShader: BEAUTY_DISPLAY_FRAGMENT,
    uniforms: { tDisplay: { value: null }, tDepth: { value: null } },
    depthFunc: THREE.AlwaysDepth,
    blending: THREE.NoBlending,
  });
  return { target: null, ...createFullFrame("uv", material) };
}
