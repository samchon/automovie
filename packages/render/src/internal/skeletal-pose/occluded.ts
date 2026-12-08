import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { readOccludedPoints } from "../raster-processing/readOccludedPoints";

/**
 * Test ordered world points against visible posed meshes.
 *
 * Treat hits within the tolerance as the point's own surface. Prepare world
 * and camera matrices first. The default tolerance is 0.01 metres.
 */
export function occluded(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
  tolerance: number = 0.01,
): boolean[] {
  return readOccludedPoints(scene, camera, points, tolerance);
}
