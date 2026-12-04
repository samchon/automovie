import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/**
 * Report which world points a camera frames: each point must project inside
 * the frame and the camera's depth range. Use it for the hand and face points
 * a signed handshape or facial marker needs in the delivery shot. Read
 * occlusion with {@link occluded}.
 *
 * @param camera The delivery camera, with updated matrices.
 * @param points The world points, metres.
 * @returns One flag per point, in order.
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
