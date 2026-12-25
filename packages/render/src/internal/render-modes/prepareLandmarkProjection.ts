import * as THREE from "three";

import type { ILandmarkFrame } from "./ILandmarkFrame";
import type { ILandmarkPixel } from "./ILandmarkPixel";

/**
 * What gives the pixel of a world point through the frame's camera, also one
 * outside the picture, and null for one behind the camera.
 */
export function prepareLandmarkProjection({
  camera,
  width,
  height,
}: Pick<ILandmarkFrame, "camera" | "width" | "height">): (
  point: THREE.Vector3,
) => ILandmarkPixel | null {
  const matrix: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const clip: THREE.Vector4 = new THREE.Vector4();
  return ({ x, y, z }: THREE.Vector3): ILandmarkPixel | null => {
    clip.set(x, y, z, 1).applyMatrix4(matrix);
    if (clip.w <= 1e-9) return null;
    return {
      x: ((clip.x / clip.w + 1) / 2) * width,
      y: ((1 - clip.y / clip.w) / 2) * height,
    };
  };
}
