import type * as THREE from "three";

import type { IDrawDownsampler } from "./IDrawDownsampler";

/**
 * Create a lazy WebGL2 GPU 1x / 2x2 filter and async PBO readback helper for
 * one draw renderer.
 *
 * Allocates no GPU objects until the first draw readback and requires Three's
 * WebGL2 `readRenderTargetPixelsAsync` (`PIXEL_PACK_BUFFER` + `gl.fenceSync`).
 */
export function createDrawDownsampler(
  renderer: IDownsamplerRenderer,
): IDrawDownsampler {
  const isWebGL2: boolean = renderer.capabilities?.isWebGL2 === true;
  const enabled: boolean =
    isWebGL2 &&
    typeof renderer.copyFramebufferToTexture === "function" &&
    typeof renderer.readRenderTargetPixelsAsync === "function";
  return {
    enabled,
    sourceWidth: 0,
    sourceHeight: 0,
    targetWidth: 0,
    targetHeight: 0,
    source: undefined,
    target: undefined,
    geometry: undefined,
    material: undefined,
    scene: undefined,
    camera: undefined,
    disposed: false,
  };
}

interface IDownsamplerCapabilities {
  readonly isWebGL2?: boolean;
}

interface IDownsamplerRenderer
  extends Pick<
    THREE.WebGLRenderer,
    "copyFramebufferToTexture" | "readRenderTargetPixelsAsync"
  > {
  readonly capabilities?: IDownsamplerCapabilities;
}
