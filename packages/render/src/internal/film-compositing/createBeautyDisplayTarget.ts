import * as THREE from "three";

import { BEAUTY_SAMPLES } from "./BEAUTY_SAMPLES";

/**
 * Make the frame a scene is drawn into as it would be on the canvas: eight-bit
 * and display-encoded under the renderer's own curve, so transparent surfaces
 * blend exactly as they do there.
 *
 * Three.js encodes only the canvas and a target it takes for a headset's, so
 * the frame carries that mark. The mark makes its multisampled buffer plain
 * eight-bit while the colour space makes its texture sRGB-decoding, and WebGL
 * resolves only between equal formats, so the format is stated for both.
 *
 * @reference Humanoit, src/studio/quality-pipeline.js at ab8ca9cf (MIT), display-referred target; https://github.com/azakhary/humanoit
 */
export function createBeautyDisplayTarget(
  width: number,
  height: number,
): THREE.WebGLRenderTarget {
  const target: THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean } =
    new THREE.WebGLRenderTarget(width, height, {
      colorSpace: THREE.SRGBColorSpace,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthTexture: new THREE.DepthTexture(width, height),
      samples: BEAUTY_SAMPLES,
    });
  target.isXRRenderTarget = true;
  target.texture.internalFormat = "RGBA8";
  return target;
}
