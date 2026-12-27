import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/**
 * Metres that one vertical pixel of a picture spans at a world point across the
 * view.
 *
 * The point is projected, shifted by one pixel row in normalized device
 * coordinates and unprojected at the same depth, so the camera's own projection
 * matrix answers for any lens.
 *
 * @param camera The camera the picture is drawn through, with current matrices.
 * @param point The world point, metres.
 * @param height The picture's height in pixels.
 */
export function measureInspectionPixel(
  camera: THREE.Camera,
  point: IAutoMovieVector3,
  height: number,
): number {
  const project: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorld.clone().invert(),
  );
  const from: THREE.Vector3 = new THREE.Vector3(point.x, point.y, point.z);
  const to: THREE.Vector3 = from.clone().applyMatrix4(project);
  // Normalized device coordinates are two units high.
  to.y += 2 / height;
  to.applyMatrix4(project.invert());
  return from.distanceTo(to);
}
