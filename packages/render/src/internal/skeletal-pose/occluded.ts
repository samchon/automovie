import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import { readOccludedPoints } from "../raster-processing/readOccludedPoints";

/**
 * Report which world points something hides from a camera: a visible mesh,
 * the signer's own body included, crosses the sight line from the camera to
 * the point before the point itself. A hit within olerance of the point is
 * its own surface, such as the skin of the hand whose pad is the point.
 * Skinned meshes are hit as displayed. Pose the scene, update its world
 * matrices and the camera's, then read the hand and face points a signed
 * exchange needs; a hidden one is not legible in that shot.
 *
 * @param scene The posed scene.
 * @param camera The delivery camera.
 * @param points The world points, metres.
 * @param tolerance Depth around each point that counts as its own surface,
 *   metres; 0.01 when absent.
 * @returns One flag per point, in order: true when it is hidden.
 */
export function occluded(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
  tolerance: number = 0.01,
): boolean[] {
  return readOccludedPoints(scene, camera, points, tolerance);
}
