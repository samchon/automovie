import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/**
 * Check ordered world points against frame and depth bounds.
 *
 * Update the camera matrices first. World points use metres.
 */
export function isObjectInSceneFrame(
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
): boolean[] {
  return points.map((point: IAutoMovieVector3): boolean => {
    const projected: THREE.Vector3 = new THREE.Vector3(
      point.x,
      point.y,
      point.z,
    ).project(camera);
    return (
      Math.abs(projected.x) <= 1 &&
      Math.abs(projected.y) <= 1 &&
      Math.abs(projected.z) <= 1
    );
  });
}
