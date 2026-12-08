import type * as THREE from "three";

import type { IDrawDownsampler } from "./IDrawDownsampler";

/**
 * Create a lazy WebGL2 GPU 2x2 area-filter downsampler for one draw renderer.
 *
 * Allocates no GPU objects until the first supersampled draw readback so
 * single-sample passes pay zero memory overhead.
 */
export function createDrawDownsampler(
  renderer: Pick<
    THREE.WebGLRenderer,
    | "capabilities"
    | "copyFramebufferToTexture"
    | "readRenderTargetPixels"
    | "getContext"
  >,
): IDrawDownsampler {
  const isWebGL2: boolean = renderer.capabilities?.isWebGL2 === true;
  const enabled: boolean =
    isWebGL2 &&
    typeof renderer.copyFramebufferToTexture === "function" &&
    typeof renderer.readRenderTargetPixels === "function";
  return {
    enabled,
    sourceWidth: 0,
    sourceHeight: 0,
    source: undefined,
    target: undefined,
    geometry: undefined,
    material: undefined,
    scene: undefined,
    camera: undefined,
    disposed: false,
  };
}
