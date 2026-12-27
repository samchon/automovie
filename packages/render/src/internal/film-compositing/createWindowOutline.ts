import type { IAutoMovieFilmStack } from "@automovie/interface";
import * as THREE from "three";

/** One texel for each corner of a window, in parts of the film from its top left. */
export function createWindowOutline(
  { place, matte }: IAutoMovieFilmStack.IWindow,
): THREE.DataTexture {
  const corners: readonly { x: number; y: number }[] = matte ?? [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  // A matte without a corner holds no pixel, as one corner does.
  const texels: Float32Array<ArrayBuffer> = new Float32Array(
    2 * Math.max(corners.length, 1),
  );
  corners.forEach(({ x, y }, index): void => {
    texels[2 * index] = place.left + x * (place.right - place.left);
    texels[2 * index + 1] = place.top + y * (place.bottom - place.top);
  });
  const texture: THREE.DataTexture = new THREE.DataTexture(
    texels,
    texels.length / 2,
    1,
    THREE.RGFormat,
    THREE.FloatType,
  );
  texture.needsUpdate = true;
  return texture;
}
