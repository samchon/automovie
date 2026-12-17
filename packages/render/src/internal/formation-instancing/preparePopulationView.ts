import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieFormationLodInput,
} from "@automovie/interface";
import * as THREE from "three";

import { readSceneDeliveryCrop } from "../camera-inspection/readSceneDeliveryCrop";

/**
 * Read a camera once, then measure how far away and how tall in pixels each
 * population member looks, the two readings `selectFormationLod` takes.
 *
 * A delivery crop counts as the whole picture's height.
 *
 * @returns A reader of a sphere's world centre and radius, metres.
 */
export function preparePopulationView(
  camera: THREE.PerspectiveCamera,
  viewportHeight: number,
): (
  center: THREE.Vector3,
  radius: number,
) => Pick<IAutoMovieFormationLodInput, "distance" | "projectedPixels"> {
  const position: THREE.Vector3 = camera.getWorldPosition(new THREE.Vector3());
  const crop: IAutoMovieDeliveryCrop | undefined = readSceneDeliveryCrop(camera);
  const halfY: number =
    Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) *
    (crop === undefined ? 1 : crop.bottom - crop.top);
  const local: THREE.Vector3 = new THREE.Vector3();
  return (center, radius) => {
    const depth: number = Math.max(
      0.001,
      -local.copy(center).applyMatrix4(camera.matrixWorldInverse).z,
    );
    return {
      distance: Math.max(0.001, position.distanceTo(center)),
      projectedPixels: (radius * viewportHeight) / (halfY * depth),
    };
  };
}
