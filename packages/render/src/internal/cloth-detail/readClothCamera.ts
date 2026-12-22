import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderClothDetail } from "../../scene/geometry/AutoMovieRenderClothDetail";
import { readSceneDeliveryCrop } from "../camera-inspection/readSceneDeliveryCrop";

/**
 * Read a drawing camera as the plain facts a cloth detail planner projects
 * with. The camera's zoom is part of `fovY`, and `height` is the drawn
 * picture's, whether or not a crop is installed.
 */
export function readClothCamera(
  camera: THREE.PerspectiveCamera,
  height: number,
): AutoMovieRenderClothDetail.ICamera {
  const position: THREE.Vector3 = camera.getWorldPosition(new THREE.Vector3());
  const rotation: THREE.Quaternion = camera.getWorldQuaternion(
    new THREE.Quaternion(),
  );
  const crop: IAutoMovieDeliveryCrop | undefined = readSceneDeliveryCrop(camera);
  return {
    camera: {
      position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
    },
    fovY: camera.getEffectiveFOV(),
    aspect: camera.aspect,
    near: camera.near,
    far: camera.far,
    ...(crop === undefined ? {} : { crop }),
    height,
  };
}
