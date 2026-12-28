import type { IAutoMovieFilmStack } from "@automovie/interface";
import * as THREE from "three";

const DEFAULT_CORNERS: readonly { readonly x: number; readonly y: number }[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

/**
 * One texel for each corner of a window, in parts of the film from its top left.
 *
 * When `reuse` already holds at least enough texels for the window's corners,
 * updates its float buffer in place and marks it for upload instead of
 * reallocating a new GPU texture every frame.
 */
export function createWindowOutline(
  { place, matte }: IAutoMovieFilmStack.IWindow,
  reuse?: THREE.DataTexture | null,
): THREE.DataTexture {
  const corners: readonly { readonly x: number; readonly y: number }[] =
    matte ?? DEFAULT_CORNERS;
  // A matte without a corner holds no pixel, as one corner does.
  const count: number = Math.max(corners.length, 1);
  let texture: THREE.DataTexture;
  let texels: Float32Array;
  if (
    reuse !== undefined &&
    reuse !== null &&
    reuse.image.width >= count &&
    reuse.image.data instanceof Float32Array
  ) {
    texture = reuse;
    texels = reuse.image.data;
  } else {
    reuse?.dispose();
    texels = new Float32Array(2 * count);
    texture = new THREE.DataTexture(
      texels,
      count,
      1,
      THREE.RGFormat,
      THREE.FloatType,
    );
  }
  const dx: number = place.right - place.left;
  const dy: number = place.bottom - place.top;
  if (corners.length === 0) {
    texels[0] = 0;
    texels[1] = 0;
  } else {
    for (let index: number = 0; index < corners.length; ++index) {
      const corner = corners[index]!;
      texels[2 * index] = place.left + corner.x * dx;
      texels[2 * index + 1] = place.top + corner.y * dy;
    }
  }
  texture.needsUpdate = true;
  return texture;
}
