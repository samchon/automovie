import type * as THREE from "three";

import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import { fitCameraAspect } from "./fitCameraAspect";

/**
 * Run `read` while a camera has the aspect of a picture, then give the camera
 * back what it had, also when `read` throws.
 *
 * What reads a subject may read the subject's camera through a reference of its
 * own, so a copy would not reach it.
 *
 * @returns What `read` returns.
 */
export function withCameraAspect<Value>(
  camera: THREE.Camera,
  aspect: number,
  read: () => Value,
): Value {
  const restore: () => void = remember(camera);
  if (!fitCameraAspect(camera, aspect)) return read();
  try {
    return read();
  } finally {
    restore();
  }
}

/** Keep what {@link fitCameraAspect} may write. */
function remember(camera: THREE.Camera): () => void {
  const projection: THREE.Matrix4 = camera.projectionMatrix.clone();
  const inverse: THREE.Matrix4 = camera.projectionMatrixInverse.clone();
  const aspect: number | undefined = isPerspectiveCamera(camera)
    ? camera.aspect
    : undefined;
  const sides: { left: number; right: number } | undefined =
    isOrthographicCamera(camera)
      ? { left: camera.left, right: camera.right }
      : undefined;
  return (): void => {
    if (isPerspectiveCamera(camera) && aspect !== undefined)
      camera.aspect = aspect;
    else if (isOrthographicCamera(camera) && sides !== undefined) {
      camera.left = sides.left;
      camera.right = sides.right;
    }
    camera.projectionMatrix.copy(projection);
    camera.projectionMatrixInverse.copy(inverse);
  };
}
