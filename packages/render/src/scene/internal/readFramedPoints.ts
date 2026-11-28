import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/*
 * Which world points a camera frames, such as the hand bones a signed
 * handshape needs: each point projects inside the frame and its depth range.
 * Read occlusion separately with `readOccludedPoints`.
 * Parameter camera: The delivery camera, with updated matrices.
 * Parameter points: The world points.
 * Returns: One flag per point, in order.
 */
export function readFramedPoints(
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
