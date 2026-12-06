import type { IAutoMovieCamera } from "@automovie/interface";
import * as THREE from "three";

import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";

/**
 * Build one authored camera as a perspective camera at its world transform.
 * The aspect is a placeholder of 1; the viewport that draws through the camera
 * sets the real aspect.
 */
export function buildCamera(cam: IAutoMovieCamera): THREE.PerspectiveCamera {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    cam.fovY,
    1,
    cam.near,
    cam.far,
  );
  applySceneObjectTransform(camera, cam.transform);
  return camera;
}
