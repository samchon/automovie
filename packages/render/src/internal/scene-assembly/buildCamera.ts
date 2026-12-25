import type {
  IAutoMovieCamera,
  IAutoMovieCameraProjection,
} from "@automovie/interface";
import * as THREE from "three";

import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { PanoramaCamera } from "./PanoramaCamera";
import { ShiftedCamera } from "./ShiftedCamera";

/**
 * Build one authored camera with its projection at its world transform.
 * The aspect is a placeholder of 1; the viewport that draws through the camera
 * sets the real aspect.
 */
export function buildCamera(cam: IAutoMovieCamera): THREE.Camera {
  const camera: THREE.Camera = createCamera(cam);
  applySceneObjectTransform(camera, cam.transform);
  return camera;
}

function createCamera({
  projection = { type: "perspective" },
  fovY,
  near,
  far,
}: IAutoMovieCamera): THREE.Camera {
  if (projection.type === "panorama")
    return project(Object.assign(new PanoramaCamera(), { near, far }));
  const { shiftX = 0, shiftY = 0 }: IAutoMovieCameraProjection.IShift = projection;
  if (projection.type === "orthographic") {
    const { height }: IAutoMovieCameraProjection.IOrthographic = projection;
    return new THREE.OrthographicCamera(
      (shiftX - 0.5) * height,
      (shiftX + 0.5) * height,
      (shiftY + 0.5) * height,
      (shiftY - 0.5) * height,
      near,
      far,
    );
  }
  if (shiftX === 0 && shiftY === 0)
    return new THREE.PerspectiveCamera(fovY, 1, near, far);
  return project(
    Object.assign(new ShiftedCamera(fovY, 1, near, far), { shiftX, shiftY }),
  );
}

function project<Camera extends THREE.Camera & { updateProjectionMatrix(): void }>(
  camera: Camera,
): Camera {
  camera.updateProjectionMatrix();
  return camera;
}
