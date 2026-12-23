import type * as THREE from "three";

import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";

/**
 * Give a camera the aspect of a picture, its width over its height.
 *
 * A perspective camera keeps its angle and lens shift. An orthographic one
 * keeps its height in metres and grows or shrinks to both sides of the middle
 * of its width. Any other camera has a projection only its owner can rebuild,
 * so it stays.
 *
 * @returns Whether the projection changed.
 */
export function fitCameraAspect(camera: THREE.Camera, aspect: number): boolean {
  if (isPerspectiveCamera(camera)) {
    if (camera.aspect === aspect) return false;
    camera.aspect = aspect;
  } else if (isOrthographicCamera(camera)) {
    const { left, right, top, bottom }: THREE.OrthographicCamera = camera;
    const width: number = Math.abs(top - bottom) * aspect;
    // Sides written from their middle come back rounded.
    if (
      Math.abs(Math.abs(right - left) - width) <=
      4 * Number.EPSILON * (Math.abs(left) + Math.abs(right) + width)
    )
      return false;
    const middle: number = (left + right) / 2;
    const half: number = (Math.sign(right - left) * width) / 2;
    camera.left = middle - half;
    camera.right = middle + half;
  } else return false;
  camera.updateProjectionMatrix();
  return true;
}
