import type { IAutoMovieSubjectBox } from "@automovie/interface";
import { Vector3, type Camera } from "three";

/**
 * Read the smallest depth along the view axis among the corners of the boxes
 * that lie in front of the camera, metres, or undefined when none does.
 */
export function nearestCameraDepth(
  camera: Camera,
  boxes: readonly IAutoMovieSubjectBox[],
): number | undefined {
  const corner: Vector3 = new Vector3();
  let nearest: number | undefined;
  for (const { min, max } of boxes)
    for (let mask: number = 0; mask < 8; ++mask) {
      // The camera looks down its local -z.
      const depth: number = -corner
        .set(
          (mask & 1) === 0 ? min.x : max.x,
          (mask & 2) === 0 ? min.y : max.y,
          (mask & 4) === 0 ? min.z : max.z,
        )
        .applyMatrix4(camera.matrixWorldInverse).z;
      if (depth > 0 && (nearest === undefined || depth < nearest))
        nearest = depth;
    }
  return nearest;
}
