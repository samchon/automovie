import type * as THREE from "three";

/** Count the pixels of a target that are not black. */
export function countLitPixels(
  renderer: THREE.WebGLRenderer,
  target: THREE.WebGLRenderTarget,
): number {
  const { width, height } = target;
  const pixels: Uint8Array = new Uint8Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  let lit: number = 0;
  for (let i: number = 0; i < pixels.length; i += 4)
    if (pixels[i]! > 0 || pixels[i + 1]! > 0 || pixels[i + 2]! > 0) ++lit;
  return lit;
}
