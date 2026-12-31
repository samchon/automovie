import * as THREE from "three";

import type { IViewCameras } from "./IViewCameras";

/** Set the complete perspective frustum of this inspection picture. */
export function perspectiveViewCamera(
  cameras: IViewCameras,
  fov: number,
  aspect: number,
  near: number,
  far: number,
): THREE.PerspectiveCamera {
  cameras.perspective ??= new THREE.PerspectiveCamera();
  const camera: THREE.PerspectiveCamera = cameras.perspective;
  camera.fov = fov;
  camera.aspect = aspect;
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  return camera;
}
